// Stedsøk og tidssone uten Open-Meteo (geokoderen deres har samme ikke-kommersielle vilkår som vær-API-et).
// Photon (komoot) søker i OpenStreetMap: https://photon.komoot.io  ·  data © OpenStreetMap-bidragsytere, ODbL.
// Kreditering står på plakatene (brand.js: CREDIT_PLACE) når stedet er slått opp her.
const PHOTON = 'https://photon.komoot.io';
const UA = { 'user-agent': 'AlmanakkNordik/1.0 (+https://almanakknordik.com)' };

// Én tidssone per land dekker alle markedene våre. Land med flere soner får hovedsonen.
const TZ = {
  NO: 'Europe/Oslo', SE: 'Europe/Stockholm', DK: 'Europe/Copenhagen', FI: 'Europe/Helsinki', IS: 'Atlantic/Reykjavik',
  FO: 'Atlantic/Faroe', SJ: 'Arctic/Longyearbyen', AX: 'Europe/Mariehamn', GL: 'America/Nuuk',
  DE: 'Europe/Berlin', NL: 'Europe/Amsterdam', BE: 'Europe/Brussels', LU: 'Europe/Luxembourg', AT: 'Europe/Vienna',
  CH: 'Europe/Zurich', FR: 'Europe/Paris', PL: 'Europe/Warsaw', CZ: 'Europe/Prague', IT: 'Europe/Rome', ES: 'Europe/Madrid',
  PT: 'Europe/Lisbon', GB: 'Europe/London', IE: 'Europe/Dublin', EE: 'Europe/Tallinn', LV: 'Europe/Riga', LT: 'Europe/Vilnius',
  US: 'America/New_York', CA: 'America/Toronto', AU: 'Australia/Sydney', NZ: 'Pacific/Auckland', JP: 'Asia/Tokyo',
};
// Ukjent land: fast forskyvning etter lengdegrad (Etc/GMT har motsatt fortegn).
const byLongitude = lon => { const h = Math.round(lon / 15); return h === 0 ? 'Etc/GMT' : `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}`; };
const tzFor = (cc, lon) => TZ[String(cc || '').toUpperCase()] || byLongitude(lon);

async function photon(path) {
  const r = await fetch(PHOTON + path, { headers: UA });
  if (!r.ok) return null;
  return (await r.json()).features?.[0] || null;
}

// Samme form som før: {name, lat, lon, country, timezone}, eller null.
export async function geocode(place) {
  const q = String(place || '').trim(); if (!q) return null;
  const f = await photon('/api/?limit=1&lang=en&q=' + encodeURIComponent(q)); if (!f) return null;
  const [lon, lat] = f.geometry.coordinates, p = f.properties || {};
  return { name: p.name || q, lat, lon, country: p.country, countryCode: p.countrycode, timezone: tzFor(p.countrycode, lon), source: 'osm' };
}

// Tidssone for et punkt (når kunden har valgt sted i kartet/adressesøket på nettsiden).
const tzCache = new Map();
export async function timeZoneAt(lat, lon) {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  if (!tzCache.has(key)) tzCache.set(key, photon(`/reverse?limit=1&lat=${lat}&lon=${lon}`)
    .then(f => tzFor(f?.properties?.countrycode, lon)).catch(() => byLongitude(lon)));
  return tzCache.get(key);
}
