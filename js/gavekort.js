// Gift card (2.12.2026): the giver pays for a poster, the recipient designs it themselves with a code.
// Research behind it: givers fear getting it wrong; recipients value things they helped make.
// Same file in the browser (js/gavekort.js) and the order worker (worker/src/gavekort.js). A6 portrait, 105 × 148 mm.
import { esc, PAPER, INK, RUST } from './brand.js';

export const GIFT_NAMES = { natten: 'The Night', dagen: 'Our Day', fullmaaner: 'Full Moons', vindblomst: 'Wind Flower', solensbuer: 'Solens buer',
  regnogsol: 'Regn og sol', solspiral: 'Sun Spiral', lyskart: 'Light Map', tidevann: 'Tide Ring', snokrystall: 'Snow Crystal' };
export const GIFT_SLUG = { natten: 'the-night', dagen: 'the-day', fullmaaner: 'full-moons', vindblomst: 'wind-flower', solensbuer: 'solens-buer',
  regnogsol: 'regn-og-sol', solspiral: 'sun-spiral', lyskart: 'light-map', tidevann: 'tide-ring', snokrystall: 'snow-crystal' };
// Codes: 8 letters and digits without look-alikes (no 0/O, 1/I/L), shown as XXXX-XXXX.
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = (rand = n => crypto.getRandomValues(new Uint8Array(n))) => { const r = rand(8); let s = ''; for (const b of r) s += ABC[b % ABC.length]; return s.slice(0, 4) + '-' + s.slice(4); };
export const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8).replace(/^(.{4})(.+)$/, '$1-$2');

// Wrap a message into lines of about n characters.
const wrap = (s, n) => { const out = []; let l = ''; for (const w of String(s || '').split(/\s+/).filter(Boolean)) { if ((l + ' ' + w).trim().length > n) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) out.push(l); return out.slice(0, 5); };

// til, fra, hilsen: the giver's words. product: pattern key. size: '50x70'. frame: label or ''. code: shown when known.
export function giftCard({ til = '', fra = '', hilsen = '', product = 'natten', size = '50x70', frame = '', code = '' }) {
  const W = 1050, H = 1480, c = W / 2;
  const t = (y, size, txt, o = {}) => `<text x="${c}" y="${y}" text-anchor="middle" font-family="${o.f || 'Jost'}" font-weight="${o.w || 300}" font-size="${size}" fill="${o.c || INK}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(txt)}</text>`;
  const o = [`<rect width="${W}" height="${H}" fill="${PAPER}"/>`];
  o.push(`<g transform="translate(${c - 66} 170) scale(3)" fill="none" stroke="${INK}" stroke-width="1"><path d="M4 22a18 18 0 0 1 36 0M10 22a12 12 0 0 1 24 0M16 22a6 6 0 0 1 12 0"/><line x1="0" y1="22.4" x2="44" y2="22.4"/><circle cx="22" cy="3.2" r="2.3" fill="${RUST}" stroke="none"/></g>`);
  o.push(t(360, 26, 'A GIFT', { f: 'Inter', w: 500, ls: 8 }));
  o.push(t(450, 66, til ? `For ${til}` : 'For you'));
  o.push(t(540, 34, 'A poster of the sky on the day'));
  o.push(t(590, 34, 'that matters to you. You choose it.'));
  wrap(hilsen, 34).forEach((l, i) => o.push(t(720 + i * 50, 32, l, { c: '#5f5b53' })));
  if (fra) o.push(t(720 + Math.max(1, wrap(hilsen, 34).length) * 50 + 30, 30, `— ${fra}`, { c: '#5f5b53' }));
  o.push(`<line x1="160" x2="${W - 160}" y1="1060" y2="1060" stroke="${INK}" stroke-opacity=".25" stroke-width="1.5"/>`);
  o.push(t(1120, 22, `${GIFT_NAMES[product] || 'Poster'} · ${size.replace('x', '×')} cm${frame ? ' · ' + frame : ''}`.toUpperCase(), { f: 'Inter', w: 500, ls: 4, c: '#6f6c64' }));
  o.push(t(1200, 30, 'Design it at almanakknordik.com/gift'));
  o.push(t(1290, 58, code || '••••-••••', { f: 'Inter', w: 500, ls: 10 }));
  o.push(t(1400, 20, 'ALMANAKK NORDIK', { f: 'Inter', w: 500, ls: 6, c: '#8b8f86' }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${o.join('')}</svg>`;
}
