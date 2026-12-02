// «Look up» card (2.12.2026): a small card in the parcel with every personal poster. The poster shows a day that
// mattered; the card sends you outside: the next full moons over your own place, and three things to notice this
// month. Research behind it: nature connectedness grows from noticing and feeling, not from facts alone.
// Same file in the browser (js/seopp.js) and in the order worker (worker/src/seopp.js). A6 landscape, 148 × 105 mm.
import { fullMoons } from './fullmaaner.js';
import { esc, MONTHS, PAPER, INK, RUST } from './brand.js';

// Three small things to notice, month by month, true across the Nordics. Calm, short, no facts for their own sake.
export const NOTICE = [
  ['The light coming back: a few minutes more every day', 'Snow that squeaks underfoot on the coldest mornings', 'The moon on snow, bright enough to walk by'],
  ['The sun clearing the rooftops again at noon', 'Blue shadows on snow in the late afternoon', 'The first birdsong before sunrise'],
  ['Day and night the same length around the 20th', 'Meltwater running under the ice', 'The first buds swelling on birch and willow'],
  ['Migrating birds overhead, in lines and in V’s', 'The smell of earth after rain', 'Evenings still light at dinner time'],
  ['Birch leaves no bigger than a mouse’s ear', 'Dawn chorus at its fullest', 'Twilight that hardly ends in the north'],
  ['The sun at its highest around the 21st', 'Nights that never get dark', 'Swifts screaming over the rooftops'],
  ['Warm stone after sunset', 'Thunder building on hot afternoons', 'The first night you need a light again'],
  ['The first stars back in the night sky', 'Shooting stars around the 12th (the Perseids)', 'Berries ripening along the paths'],
  ['Day and night the same length around the 22nd', 'Mist lying in the valleys in the morning', 'The first yellow leaves'],
  ['The low sun turning everything gold', 'Geese leaving, calling in the dark', 'Frost on the grass at dawn'],
  ['Northern lights on clear, dark nights', 'Bare trees showing their shapes', 'The quiet before the first snow'],
  ['The sun at its lowest around the 21st', 'Long blue hours at both ends of the day', 'The full moon riding high at midnight'],
];

// The next n full moons (local evening date, height at midnight) from a given day.
export function nextFullMoons(lat, lon, tz = 'Europe/Oslo', from = new Date(), n = 3) {
  const y = from.getUTCFullYear(), today = from.toISOString().slice(0, 10);
  return [...fullMoons(y, lat, lon, tz), ...fullMoons(y + 1, lat, lon, tz)].filter(m => m.date >= today).slice(0, n);
}

const fmt = iso => { const [y, m, d] = iso.split('-').map(Number); const wd = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }); return `${wd} ${d} ${MONTHS[m - 1]}`; };

// SVG of the card. place: {name, lat, lon, tz}. from: the day it is made (the card in the parcel looks ahead from then).
export function seOppCard({ name, lat, lon, tz = 'Europe/Oslo', from = new Date() }) {
  const W = 1480, H = 1050, moons = nextFullMoons(lat, lon, tz, from), month = from.getUTCMonth();
  const t = (x, y, size, txt, o = {}) => `<text x="${x}" y="${y}" font-family="${o.f || 'Jost'}" font-weight="${o.w || 300}" font-size="${size}" fill="${o.c || INK}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(txt)}</text>`;
  const o = [`<rect width="${W}" height="${H}" fill="${PAPER}"/>`];
  o.push(t(110, 170, 26, 'LOOK UP', { f: 'Inter', w: 500, ls: 8 }));
  o.push(t(110, 260, 64, `The next full moons over ${name}`));
  moons.forEach((m, i) => {
    const y = 380 + i * 112, up = m.alt >= 0;
    o.push(up ? `<circle cx="140" cy="${y - 16}" r="22" fill="${RUST}"/>` : `<circle cx="140" cy="${y - 16}" r="21" fill="none" stroke="${RUST}" stroke-width="2"/>`);
    o.push(t(200, y, 44, fmt(m.date)));
    o.push(t(200, y + 40, 24, up ? `${Math.round(m.alt)}° above the horizon at midnight` : 'Below the horizon at midnight: look for it rising in the evening', { c: '#6f6c64' }));
  });
  o.push(`<line x1="110" x2="${W - 110}" y1="740" y2="740" stroke="${INK}" stroke-opacity=".25" stroke-width="1.5"/>`);
  o.push(t(110, 800, 26, `THIS ${MONTHS[month].toUpperCase()}, NOTICE`, { f: 'Inter', w: 500, ls: 6 }));
  NOTICE[month].forEach((s, i) => o.push(t(110, 860 + i * 52, 34, s)));
  o.push(t(W - 110, H - 70, 22, 'ALMANAKK NORDIK', { f: 'Inter', w: 500, ls: 6, a: 'end', c: '#8b8f86' }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${o.join('')}</svg>`;
}
