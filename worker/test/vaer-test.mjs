// Sjekker værdata fra Open-Meteos åpne datasett (AWS, CC BY 4.0) mot tallene API-et ga 29.11.2026,
// og tegner en vindblomst med krediteringslinjen: test/ut/vaer-*.png. Krever nett. `npm run test:vaer`
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { yearOfWeather, nightWeather, windHours, tzOffset, ifsPoint } from '../src/weather.js';
import { vindblomst, hoursToH } from '../src/vindblomst.js';
import { withCredit } from '../src/brand.js';

const sum = a => a.reduce((s, x) => s + (x ?? 0), 0), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} mot ${b}`);
// Fasit fra archive-api.open-meteo.com (best_match), samme rutepunkt som API-et valgte.
const FASIT = { Oslo: [59.8594, 10.8083, 884, 2795, 2.58], München: [48.1195, 11.55, 841, 3016, 2.34] };
for (const [n, [lat, lon, rain, sunH, wind]] of Object.entries(FASIT)) {
  const t = Date.now(), y = await yearOfWeather(lat, lon, 2025), w = await windHours(lat, lon, '2025-01-01', '2025-12-31', 'UTC');
  near(sum(y.rain), rain, 3, `${n} nedbør`); near(sum(y.sun) / 3600, sunH, 15, `${n} soltimer`); near(sum(w.speed) / w.speed.length, wind, 0.02, `${n} vind`);
  assert.equal(y.rain.length, 365); assert.equal(w.speed.length, 8760);
  console.log(`${n} 2025: ${sum(y.rain).toFixed(0)} mm, ${(sum(y.sun) / 3600).toFixed(0)} soltimer, ${(sum(w.speed) / w.speed.length).toFixed(2)} m/s (${((Date.now() - t) / 1e3).toFixed(1)} s)`);
}
// Tidssoner og skjøten ERA5 → IFS
assert.equal(tzOffset('Europe/Oslo', '2025-07-01', 12), 7200); assert.equal(tzOffset('Europe/Oslo', '2025-01-01', 12), 3600);
assert.equal(ifsPoint(90, 0), 0); assert.equal(ifsPoint(-90, 342), 6599679);
assert.equal((await windHours(59.91, 10.75, '2022-12-31', '2023-01-01', 'Europe/Oslo')).speed.filter(x => x != null).length, 48);
const n52 = await nightWeather(59.91, 10.75, '1952-02-15', 3, 'Europe/Oslo'); assert.ok(n52.temp < 0 && n52.utcOffset === 3600); console.log('Natt 15.2.1952 Oslo:', n52);
const amy = await windHours(59.91, 10.75, '2025-10-04', '2025-10-04', 'Europe/Oslo'); assert.equal(amy.speed.length, 24);

// Plakat med kreditering
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts = ['Jost-Light', 'Jost-Regular', 'Inter-Regular', 'Inter-Medium'].map(f => readFileSync(new URL(`../fonts/${f}.ttf`, import.meta.url)));
const png = svg => new Resvg(svg, { fitTo: { mode: 'width', value: 1500 }, font: { fontBuffers: fonts, loadSystemFonts: false, defaultFontFamily: 'Inter' } }).render().asPng();
mkdirSync(new URL('./ut/', import.meta.url), { recursive: true });
const w = await windHours(59.91, 10.75, '2025-01-01', '2025-12-31', 'Europe/Oslo');
const svg = withCredit(vindblomst({ version: 'year', style: '1', size: '50x70', name: 'Oslo', lat: 59.91, lon: 10.75, year: 2025, H: hoursToH(w.speed, w.dir) }), { weather: true, place: true });
assert.ok(svg.includes('CC BY 4.0') && svg.includes('OpenStreetMap'));
writeFileSync(new URL('./ut/vaer-vindblomst-oslo-2025.png', import.meta.url), png(svg));
console.log('ok');
