// Værdata uten Open-Meteo-API-et (som bare er gratis for ikke-kommersiell bruk).
// Vi leser de samme modelldataene direkte fra Open-Meteos åpne datasett på AWS:
//   s3://openmeteo, lisens CC BY 4.0 (kommersiell bruk tillatt, kreditering påkrevd)
//   https://registry.opendata.aws/open-meteo/  ·  https://github.com/open-meteo/open-data
// Modeller:
//   fra 1.1.2023    ECMWF IFS 9 km (det API-et selv bruker som «best match»)
//   1940–2022       Copernicus ERA5 0,25°
// Ingen nøkkel, konto eller server. Tallene er kontrollert mot API-et (Oslo og München 2025: lik nedbør og vind).
// Kreditering står på plakatene (brand.js: CREDIT_WEATHER).
import { OmFileReader, OmHttpBackend, OmDataType } from '@openmeteo/file-reader';
export { geocode, timeZoneAt } from './geo.js';

const S3 = 'https://openmeteo.s3.amazonaws.com/data/';
const CHUNK = 504;                        // timer per løpende chunk-fil (static/meta.json)
const ERA5_LAST_YEAR_FILE = 2021;         // ERA5 year_YYYY.om finnes 1940–2021, deretter chunk_N.om
const IFS_FROM = Date.UTC(2023, 0, 1);    // IFS i bøtta har hele timer fra 31.12.2022 01 UTC
const H = 3600e3;

// ERA5: 0,25°-rutenett, 721 breddegrader fra -90, 1440 lengdegrader fra -180. Dimensjoner [lat, lon, tid].
const era5Cell = (lat, lon) => [Math.round((lat + 90) / 0.25), ((Math.round((lon + 180) / 0.25) % 1440) + 1440) % 1440];
// IFS: redusert gaussisk O1280, 6 599 680 punkter. Dimensjoner [1, punkt, tid].
// Rad r (1 = nærmest nordpolen) har 4r+16 punkter fra 0° øst; sørlig halvkule er speilet.
export function ifsPoint(lat, lon) {
  const N = 1280, row = Math.min(2 * N, Math.max(1, Math.round((90 - lat) / 180 * 2 * N + 0.5)));
  const k = row <= N ? row : 2 * N + 1 - row, n = 4 * k + 16, before = r => 2 * r * (r - 1) + 16 * (r - 1);
  const north = 2 * N * (N + 1) + 16 * N;
  const start = row <= N ? before(row) : north + (north - before(k) - n);
  return start + Math.round((((lon % 360) + 360) % 360) / 360 * n) % n;
}

const readers = new Map();
function reader(url) {
  if (!readers.has(url)) readers.set(url, OmFileReader.create(new OmHttpBackend({ url })).catch(e => { readers.delete(url); throw e; }));
  return readers.get(url);
}

// Mellomlagring: Cloudflare Cache API i Workeren, minne ellers. Gamle data endres aldri;
// de siste ~3 månedene kan ERA5 rette (ERA5T), så de lagres bare et døgn.
const mem = new Map();
async function cached(key, fresh, fn) {
  const cache = globalThis.caches?.default, url = 'https://vaerdata.cache/' + key;
  if (cache) { const hit = await cache.match(url); if (hit) return hit.json(); }
  else if (mem.has(key)) return mem.get(key);
  const val = await fn();
  if (cache) await cache.put(url, new Response(JSON.stringify(val), { headers: { 'cache-control': `public, max-age=${fresh ? 86400 : 31536000}` } }));
  else { if (mem.size > 500) mem.clear(); mem.set(key, val); }
  return val;
}

async function readPart(model, variable, file, sel, a, b, fresh) {
  const key = `${model}/${variable}/${file}/${sel.join('_')}/${a}-${b}`;
  return cached(key, fresh, async () => {
    const r = await reader(S3 + model + '/' + variable + '/' + file);
    const v = await r.read({ type: OmDataType.FloatArray, ranges: [{ start: sel[0], end: sel[0] + 1 }, { start: sel[1], end: sel[1] + 1 }, { start: a, end: b }] });
    return Array.from(v, z => Number.isNaN(z) ? null : Math.round(z * 100) / 100);
  });
}

// Én variabel for ett sted, timene [t0, t1) i UTC (ms). Modell velges per time.
export async function series(variable, lat, lon, t0, t1) {
  const [y, x] = era5Cell(lat, lon), p = ifsPoint(lat, lon), parts = [];
  const h1 = Math.floor(t1 / H); let h = Math.floor(t0 / H);
  while (h < h1) {
    let model, file, start, end, sel;
    if (h * H >= IFS_FROM) {
      const c = Math.floor(h / CHUNK); model = 'ecmwf_ifs'; file = `chunk_${c}.om`; start = c * CHUNK; end = start + CHUNK; sel = [0, p];
    } else {
      const year = new Date(h * H).getUTCFullYear(); model = 'copernicus_era5'; sel = [y, x];
      if (year <= ERA5_LAST_YEAR_FILE) { start = Date.UTC(year, 0, 1) / H; end = Date.UTC(year + 1, 0, 1) / H; file = `year_${year}.om`; }
      else { const c = Math.floor(h / CHUNK); start = c * CHUNK; end = start + CHUNK; file = `chunk_${c}.om`; }
      end = Math.min(end, IFS_FROM / H);
    }
    const b = Math.min(h1, end);
    parts.push(readPart(model, variable, file, sel, h - start, b - start, b * H > Date.now() - 100 * 86400e3).then(v => [h, v]));
    h = b;
  }
  return (await Promise.all(parts)).sort((a, b) => a[0] - b[0]).flatMap(([, v]) => v);
}

// Solhøyde (cos senitvinkel), NOAA-tilnærming.
function cosZenith(lat, lon, t) {
  const d = t / 86400e3 - 10957.5, g = (357.529 + 0.98560028 * d) * Math.PI / 180;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180;
  const e = (23.439 - 3.6e-7 * d) * Math.PI / 180, dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const ha = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) * Math.PI / 180 - ra, p = lat * Math.PI / 180;
  return Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha);
}
// Solskinnstid (s) per time etter WMO: direkte normalstråling > 120 W/m².
// direct_radiation er snittet over timen som slutter ved tidsstempelet; timen deles i 12 steg.
function sunshine(direct, lat, lon, t0) {
  return direct.map((dr, i) => {
    if (!dr) return 0; const cs = [];
    for (let k = 0; k < 12; k++) cs.push(cosZenith(lat, lon, t0 + (i - 1 + (k + .5) / 12) * H));
    const mean = cs.reduce((a, c) => a + Math.max(0, c), 0) / 12; if (mean <= 0) return 0;
    return cs.filter(c => c > 0.02 && dr / mean > 120).length * 300;
  });
}

// Tidssoneforskyvning (s) for lokal dato og time, via Intl (finnes i nettleser, Node og Worker).
export function tzOffset(timeZone, date, hour = 0) {
  const t = Date.parse(date + 'T00:00:00Z') + hour * H;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - t) / 1e3);
}

// ---- Samme grensesnitt som før; timeZone erstatter API-ets timezone=auto ----

// Hele året i UTC-døgn: nedbør (mm) og sol (s) per dag.
export async function yearOfWeather(lat, lon, year) {
  const t0 = Date.UTC(year, 0, 1), t1 = Date.UTC(year + 1, 0, 1);
  const [p, d] = await Promise.all([series('precipitation', lat, lon, t0, t1), series('direct_radiation', lat, lon, t0, t1)]);
  const s = sunshine(d, lat, lon, t0), rain = [], sun = [];
  for (let i = 0; i < p.length / 24; i++) {
    rain.push(Math.round(p.slice(i * 24, i * 24 + 24).reduce((a, b) => a + (b ?? 0), 0) * 10) / 10);
    sun.push(s.slice(i * 24, i * 24 + 24).reduce((a, b) => a + b, 0));
  }
  return { rain, sun };
}

// «Patterns» (21.12.2026): året i vind, UTC-døgn som forhåndsdataene: døgnets maks vind (km/t) og retningen vinden kom fra (grader).
export async function windDays(lat, lon, year) {
  const t0 = Date.UTC(year, 0, 1), t1 = Date.UTC(year + 1, 0, 1);
  const [u, v] = await Promise.all(['wind_u_component_10m', 'wind_v_component_10m'].map(n => series(n, lat, lon, t0, t1)));
  const wind = [], wdir = [];
  for (let d = 0; d < u.length / 24; d++) { let wm = null, uu = 0, vv = 0;
    for (let h = d * 24; h < d * 24 + 24; h++) { if (u[h] == null || v[h] == null) continue; wm = Math.max(wm ?? 0, Math.hypot(u[h], v[h]) * 3.6); uu += -u[h]; vv += -v[h]; }
    wind.push(wm); wdir.push(wm == null ? null : Math.round((Math.atan2(uu, vv) * 180 / Math.PI + 360) % 360)); }
  return { wind, wdir };
}

// Været én bestemt time (lokal tid på stedet). date 'YYYY-MM-DD', hour 0-23.
export async function nightWeather(lat, lon, date, hour, timeZone = 'Europe/Oslo') {
  const off = tzOffset(timeZone, date, hour), t = Date.parse(date + 'T00:00:00Z') + hour * H - off * 1e3;
  const one = v => series(v, lat, lon, t, t + H).then(a => a[0])
    .catch(e => { if (v === 'cloud_cover') return null; throw e; });   // ERA5 cloud cover is missing in the open bucket for 2022
  const [temp, cloud, rain, snowWe, u, v] = await Promise.all(['temperature_2m', 'cloud_cover', 'precipitation',
    'snowfall_water_equivalent', 'wind_u_component_10m', 'wind_v_component_10m'].map(one));
  return { temp, cloud, rain, snow: snowWe == null ? null : Math.round(snowWe * 0.7 * 100) / 100,   // cm snø = 0,7 × mm vann, som API-et
           wind: u == null || v == null ? null : Math.hypot(u, v), utcOffset: off };
}

// Vindblomst: timevind for et helt år eller én dag (lokal tid). Fart i m/s, retning dit vinden kommer fra.
export async function windHours(lat, lon, start, end, timeZone = 'Europe/Oslo') {
  const off = tzOffset(timeZone, start, 0);
  const t0 = Date.parse(start + 'T00:00:00Z') - off * 1e3, t1 = Date.parse(end + 'T00:00:00Z') + 24 * H - off * 1e3;
  const [u, v, gust] = await Promise.all(['wind_u_component_10m', 'wind_v_component_10m', 'wind_gusts_10m'].map(n => series(n, lat, lon, t0, t1)));
  return {
    speed: u.map((x, i) => x == null || v[i] == null ? null : Math.hypot(x, v[i])),
    dir: u.map((x, i) => x == null || v[i] == null ? null : (Math.atan2(-x, -v[i]) * 180 / Math.PI + 360) % 360),
    gust,
  };
}

// Snøkrystall: døgnets middeltemperatur (°C) på stedet, lokal dato.
export async function dayMeanTemp(lat, lon, date, timeZone = 'Europe/Oslo') {
  const off = tzOffset(timeZone, date, 12), t0 = Date.parse(date + 'T00:00:00Z') - off * 1e3;
  const t = (await series('temperature_2m', lat, lon, t0, t0 + 24 * H)).filter(v => v != null);
  if (!t.length) throw new Error('Ingen temperatur');
  return t.reduce((a, b) => a + b, 0) / t.length;
}
