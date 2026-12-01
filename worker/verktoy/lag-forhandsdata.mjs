// Lager forhåndsberegnede værdata for de faste stedene, så nettsidens forhåndsvisninger slipper Open-Meteos API
// (gratisnivået er ikke-kommersielt). Samme åpne datasett som trykkfilene: s3://openmeteo, CC BY 4.0.
// Bruk (fra worker/): node verktoy/lag-forhandsdata.mjs <ut-mappe> [fraÅr] [tilÅr]
// Én fil per sted og år: <ut>/<slug>/<år>.bin, Int16 little-endian, -32768 = mangler.
//   Per dag (lokal kalenderdag, 365/366), 11 tall:
//   0 tmax ×10 (UTC-døgn)   1 nedbør mm ×10 (UTC)   2 solskinn minutter (UTC)   3 maks vind km/t ×10 (UTC)   4 vindretning grader (UTC)
//   5 døgnmiddel temp ×10 (lokal dag, som dayMeanTemp)
//   6–10 kl. 23 lokal tid (som nightWeather): temp ×10, skydekke %, nedbør mm ×10, snø cm ×10, vind m/s ×10
//   Deretter vindblomst-histogram for året: 36 retninger × 7 fartstrinn, Uint16 (som windHours + vindblomst-siden).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { series, tzOffset } from '../src/weather.js';
const OUT = process.argv[2], Y0 = +(process.argv[3] || 1940), Y1 = +(process.argv[4] || 2025);
const src = readFileSync(new URL('../../js/konfig.js', import.meta.url), 'utf8');
const PLACES = JSON.parse(src.match(/export const PLACES=(\[.*?\]);/)[1]);
export const slug = n => n.toLowerCase().normalize('NFD').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
const H = 3600e3, NA = -32768;
function cosZenith(lat, lon, t) {
  const d = t / 86400e3 - 10957.5, g = (357.529 + 0.98560028 * d) * Math.PI / 180;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180;
  const e = (23.439 - 3.6e-7 * d) * Math.PI / 180, dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const ha = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) * Math.PI / 180 - ra, p = lat * Math.PI / 180;
  return Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha);
}
const sunSec = (dr, lat, lon, t) => { if (!dr) return 0; const cs = []; for (let k = 0; k < 12; k++) cs.push(cosZenith(lat, lon, t + (-1 + (k + .5) / 12) * H));
  const mean = cs.reduce((a, c) => a + Math.max(0, c), 0) / 12; if (mean <= 0) return 0; return cs.filter(c => c > 0.02 && dr / mean > 120).length * 300; };
const q = (v, f = 10) => v == null || Number.isNaN(v) ? NA : Math.max(-32767, Math.min(32767, Math.round(v * f)));
const VARS = ['temperature_2m', 'precipitation', 'direct_radiation', 'wind_u_component_10m', 'wind_v_component_10m', 'cloud_cover', 'snowfall_water_equivalent'];

async function placeYear([name, lat, lon, tz], y) {
  const T0 = Math.max(Date.UTC(y, 0, 1) - 2 * 86400e3, Date.UTC(1940, 0, 1)), T1 = Math.min(Date.UTC(y + 1, 0, 1) + 2 * 86400e3, Math.floor((Date.now() - 6 * 86400e3) / H) * H);
  const D = Object.fromEntries(await Promise.all(VARS.map(v => series(v, lat, lon, T0, T1).then(a => [v, a])
    // ERA5 cloud cover is missing in the open bucket for 2022; those nights get no cloud value.
    .catch(e => { if (v !== 'cloud_cover') throw e; return [v, new Array(Math.round((T1 - T0) / H)).fill(null)]; }))));
  const at = (v, t) => { const i = Math.round((t - T0) / H); return i >= 0 && i < D[v].length ? D[v][i] : null; };
  const days = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400e3, out = new Int16Array(days * 11 + 252);
  for (let d = 0; d < days; d++) {
    const date = new Date(Date.UTC(y, 0, 1) + d * 86400e3).toISOString().slice(0, 10), u0 = Date.UTC(y, 0, 1) + d * 86400e3, r = out.subarray(d * 11, d * 11 + 11);
    // UTC-døgn (som yearOfWeather og forsidens eksempel)
    let tmax = null, rain = 0, sun = 0, wmax = null, uu = 0, vv = 0, n = 0, ok = true;
    for (let h = 0; h < 24; h++) { const t = u0 + h * H, tt = at('temperature_2m', t), p = at('precipitation', t), u = at('wind_u_component_10m', t), v = at('wind_v_component_10m', t);
      if (tt == null || u == null) { ok = false; continue; } n++;
      tmax = tmax == null ? tt : Math.max(tmax, tt); rain += p ?? 0; sun += sunSec(at('direct_radiation', t), lat, lon, t);
      const s = Math.hypot(u, v); wmax = Math.max(wmax ?? 0, s); uu += -u; vv += -v; }
    if (ok && n === 24) { r.set([q(tmax), q(rain), Math.round(sun / 60), q(wmax * 3.6), Math.round((Math.atan2(uu, vv) * 180 / Math.PI + 360) % 360)], 0); }
    else r.set([NA, NA, NA, NA, NA], 0);
    // lokal dag, middeltemperatur
    const off12 = tzOffset(tz, date, 12), l0 = u0 - off12 * 1e3; let s = 0, c = 0;
    for (let h = 0; h < 24; h++) { const v = at('temperature_2m', l0 + h * H); if (v != null) { s += v; c++; } }
    r[5] = c ? q(s / c) : NA;
    // kl. 23 lokal tid
    const t23 = u0 + 23 * H - tzOffset(tz, date, 23) * 1e3, u = at('wind_u_component_10m', t23), v = at('wind_v_component_10m', t23), sw = at('snowfall_water_equivalent', t23);
    r[6] = q(at('temperature_2m', t23)); r[7] = q(at('cloud_cover', t23), 1); r[8] = q(at('precipitation', t23));
    r[9] = sw == null ? NA : q(Math.round(sw * 0.7 * 100) / 100); r[10] = u == null || v == null ? NA : q(Math.hypot(u, v));
  }
  // vindblomst-histogram, lokal tid som windHours(…, 'Y-01-01', 'Y-12-31', tz)
  const off = tzOffset(tz, `${y}-01-01`, 0), w0 = Date.UTC(y, 0, 1) - off * 1e3, w1 = Date.UTC(y + 1, 0, 1) - off * 1e3, hist = new Uint16Array(252);
  for (let t = w0; t < w1; t += H) { const u = at('wind_u_component_10m', t), v = at('wind_v_component_10m', t); if (u == null || v == null) continue;
    const sp = Math.hypot(u, v), dir = (Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360; hist[(Math.round(dir / 10) % 36) * 7 + Math.min(6, Math.floor(sp / 2))]++; }
  out.set(new Int16Array(hist.buffer), days * 11);
  return out;
}

const jobs = [];
for (const p of PLACES) for (let y = Y0; y <= Y1; y++) jobs.push([p, y]);
let done = 0, fail = 0; const t0 = Date.now();
async function worker() { for (;;) { const j = jobs.shift(); if (!j) return; const [p, y] = j, dir = `${OUT}/${slug(p[0])}`, f = `${dir}/${y}.bin`;
  if (existsSync(f)) { done++; continue; }
  for (let a = 1; a <= 3; a++) { try { const b = await placeYear(p, y); mkdirSync(dir, { recursive: true }); writeFileSync(f, Buffer.from(b.buffer)); break; }
    catch (e) { if (a === 3) { fail++; console.log('FEIL', p[0], y, e.message); } else await new Promise(r => setTimeout(r, 3000 * a)); } }
  if (++done % 50 === 0) console.log(done, 'ferdig', Math.round((Date.now() - t0) / 1000), 's'); } }
await Promise.all(Array.from({ length: +(process.env.PAR || 6) }, worker));
writeFileSync(`${OUT}/steder.json`, JSON.stringify(PLACES.map(p => [p[0], slug(p[0]), p[1], p[2], p[3]])));
console.log('ferdig', done, 'feil', fail, Math.round((Date.now() - t0) / 1000), 's');
