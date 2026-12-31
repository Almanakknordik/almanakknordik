// Weather for the previews, without Open-Meteo's API (its free tier is for non-commercial use only).
// The numbers are worked out in advance from the same open dataset the printed posters use
// (Open-Meteo on AWS, s3://openmeteo, CC BY 4.0) for the places in the list, 1940 until about a week ago:
// data/vaer/<place>/<year>.bin, made by worker/verktoy/lag-forhandsdata.mjs (the file layout is described there).
// Other places, other hours and the most recent days are read from our own worker (GET /vaer, 31.12.2026): the same open data
// and the same functions as the printed poster. remote() keeps what it has fetched and tries twice.
// Place search uses OpenStreetMap (Nominatim, then Photon); only the typed text is sent.
const BASE = new URL('../data/vaer/', import.meta.url), NA = -32768, N = 11;
export class NoData extends Error { constructor() { super('nodata'); } }

const VAER = 'https://almanakk-ditt-aar.kaareclaesson.workers.dev/vaer';
const got = new Map();
async function remote(type, q) {
  const k = type + '?' + new URLSearchParams(q);
  if (!got.has(k)) got.set(k, (async () => { for (let i = 0; ; i++) {
    let r; try { r = await fetch(`${VAER}?${new URLSearchParams({ type, ...q })}`, { signal: AbortSignal.timeout?.(20000) }); } catch (e) { if (i) throw new Error('data'); continue; }
    if (r.ok) return r.json(); if (r.status === 404 || r.status === 400) throw new NoData(); if (i) throw new Error('data'); } })().catch(e => { got.delete(k); throw e; }));
  return got.get(k);
}
// First the numbers that lie on the site; only when they are missing, the worker.
const orRemote = (local, type, q) => local.catch(e => { if (!(e instanceof NoData)) throw e; return remote(type, q); });

let list = null;
export const places = () => list ??= fetch(new URL('steder.json', BASE)).then(r => r.json());   // [name, slug, lat, lon, tz]
const km = (a, b, c, d) => { const r = Math.PI / 180; return 6371 * Math.acos(Math.min(1, Math.sin(a * r) * Math.sin(c * r) + Math.cos(a * r) * Math.cos(c * r) * Math.cos((b - d) * r))); };
// The listed place at (or within 12 km of) a point, or null.
export async function placeAt(lat, lon) {
  let best = null, bd = 12;
  for (const p of await places()) { const d = km(lat, lon, p[2], p[3]); if (d <= bd) { bd = d; best = p; } }
  return best;
}
export async function placeNamed(name) {
  const n = String(name || '').trim().toLowerCase();
  return (await places()).find(p => p[0].toLowerCase() === n || p[1] === n) || null;
}

const years = new Map();
function yearFile(slug, y) {
  const k = slug + '/' + y;
  if (!years.has(k)) years.set(k, fetch(new URL(`${slug}/${y}.bin`, BASE)).then(r => { if (!r.ok) throw new NoData(); return r.arrayBuffer(); })
    .then(b => new Int16Array(b)).catch(e => { years.delete(k); throw e instanceof NoData ? e : new NoData(); }));
  return years.get(k);
}
const dayIndex = date => { const [y, m, d] = date.split('-').map(Number); return [y, (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5]; };
const val = (a, i, f = 10) => a[i] === NA ? null : a[i] / f;
async function listed(lat, lon) { const p = await placeAt(lat, lon); if (!p) throw new NoData(); return p; }

// UTC offset (seconds) of a time zone at a local date and hour.
export function tzOffset(timeZone, date, hour = 0) {
  const t = Date.parse(date + 'T00:00:00Z') + hour * 3600e3;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - t) / 60e3) * 60;
}

// A whole year, day by day (front page): {tmax, rain, wind (km/h), wdir, sun (s)}.
export const yearDaily = (lat, lon, year) => orRemote(yearDailyListed(lat, lon, year), 'aar', { lat, lon, year });
async function yearDailyListed(lat, lon, year) {
  const p = await listed(lat, lon), a = await yearFile(p[1], year), days = (a.length - 252) / N, o = { tmax: [], rain: [], wind: [], wdir: [], sun: [] };
  for (let d = 0; d < days; d++) { if (a[d * N] === NA) throw new NoData();
    o.tmax.push(val(a, d * N)); o.rain.push(val(a, d * N + 1)); o.sun.push(a[d * N + 2] * 60); o.wind.push(val(a, d * N + 3)); o.wdir.push(a[d * N + 4]); }
  return { ...o, place: p[0] };
}
// Wind Flower year: 36 directions × 7 speed steps, hours counted.
export const windYear = (lat, lon, year) => orRemote(windYearListed(lat, lon, year), 'vindaar', { lat, lon, year }).then(r => r.H || r);
async function windYearListed(lat, lon, year) {
  const p = await listed(lat, lon), a = await yearFile(p[1], year), h = new Uint16Array(a.slice(a.length - 252).buffer);
  if (h.reduce((s, x) => s + x, 0) < 8592) throw new NoData();   // at most a week missing, as in the worker
  return Array.from({ length: 36 }, (_, k) => Array.from(h.slice(k * 7, k * 7 + 7)));
}
// Snow Crystal: mean temperature of the local day.
export const dayMeanTemp = (lat, lon, date, tz = '') => orRemote(dayMeanTempListed(lat, lon, date), 'temp', { lat, lon, date, tz }).then(r => r.temp ?? r);
async function dayMeanTempListed(lat, lon, date) {
  const p = await listed(lat, lon), [y, d] = dayIndex(date), t = val(await yearFile(p[1], y), d * N + 5);
  if (t == null) throw new NoData(); return t;
}
// The Night at any other hour or place, from the worker.
export const nightWeatherRemote = (lat, lon, date, hour, tz = '') => remote('natt', { lat, lon, date, hour, tz });
// The Night: the weather at 23:00 local time (the "Night" choice) for the listed places.
export async function nightWeather(lat, lon, date, hour) {
  if (hour !== 23) throw new NoData();
  const p = await listed(lat, lon), [y, d] = dayIndex(date), a = await yearFile(p[1], y), i = d * N + 6;
  if (a[i] === NA) throw new NoData();
  return { temp: val(a, i), cloud: val(a, i + 1, 1), rain: val(a, i + 2), snow: val(a, i + 3), wind: val(a, i + 4),
    part: a[i + 1] === NA && y !== 2022,   // the files lack cloud cover for 2021–2023, the open data only for 2022: the page asks the worker for the rest
    utcOffset: tzOffset(p[4], date, 23) };
}

// Time zone: one per country covers the markets; elsewhere a fixed offset by longitude.
const TZ = { NO: 'Europe/Oslo', SE: 'Europe/Stockholm', DK: 'Europe/Copenhagen', FI: 'Europe/Helsinki', IS: 'Atlantic/Reykjavik',
  FO: 'Atlantic/Faroe', SJ: 'Arctic/Longyearbyen', AX: 'Europe/Mariehamn', GL: 'America/Nuuk', DE: 'Europe/Berlin', NL: 'Europe/Amsterdam',
  BE: 'Europe/Brussels', LU: 'Europe/Luxembourg', AT: 'Europe/Vienna', CH: 'Europe/Zurich', FR: 'Europe/Paris', PL: 'Europe/Warsaw',
  CZ: 'Europe/Prague', IT: 'Europe/Rome', ES: 'Europe/Madrid', PT: 'Europe/Lisbon', GB: 'Europe/London', IE: 'Europe/Dublin',
  EE: 'Europe/Tallinn', LV: 'Europe/Riga', LT: 'Europe/Vilnius', US: 'America/New_York', CA: 'America/Toronto', AU: 'Australia/Sydney',
  NZ: 'Pacific/Auckland', JP: 'Asia/Tokyo' };
const byLon = lon => { const h = Math.round(lon / 15); return h === 0 ? 'Etc/GMT' : `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}`; };
export const tzFor = (cc, lon) => TZ[String(cc || '').toUpperCase()] || byLon(lon);

// Place search: Nominatim first (street addresses), then Photon. {name, lat, lon, found, street, town, tz} or throws 'nf'.
// Places picked from the suggestion list (js/stedsforslag.js): the exact point, so search() does not guess again.
const picked = new Map();
export const remember = (label, place) => picked.set(label, place);
export async function search(q) {
  if (picked.has(q)) return picked.get(q);
  let p = null;
  try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=en&q=' + encodeURIComponent(q))).json();
    if (r && r.length) { const a = r[0].address || {}, town = a.city || a.town || a.village || a.hamlet || a.municipality || '';
      const street = a.road ? (a.road + (a.house_number ? ' ' + a.house_number : '')) : '', lon = +(+r[0].lon).toFixed(4);
      p = { name: street || r[0].name || town || q.split(',')[0].trim(), lat: +(+r[0].lat).toFixed(4), lon, found: r[0].display_name, street: !!street, town, tz: tzFor(a.country_code, lon) }; } } catch (_) {}
  if (!p) { const f = (await (await fetch('https://photon.komoot.io/api/?limit=1&lang=en&q=' + encodeURIComponent(q))).json()).features?.[0];
    if (!f) throw new Error('nf'); const [lon, lat] = f.geometry.coordinates, s = f.properties || {};
    p = { name: s.name || q, lat: +lat.toFixed(4), lon: +lon.toFixed(4), found: [s.name, s.state, s.country].filter(Boolean).join(', '), tz: tzFor(s.countrycode, lon) }; }
  return p;
}
