// «Nature's Patterns» (21.12.2026): året i vind på ett sted, tegnet som et naturmønster kunden velger selv.
// Samme fil i js/ (forhåndsvisning) og worker/src/ (trykkfil), som de andre motivene.
// Data: daglig sterkeste vind (km/t) og vindretning for hele året datoen ligger i, januar til venstre og desember til høyre.
// Kundens dag er den ene aksenten (rust). Ingen tilfeldighet utenom et fast frø laget av sted og dato, så samme valg gir samme plakat.
// Mønstrene: Voronoi-celler, steiner (sirkelpakking), bikube, Turing (reaksjon-diffusjon) og havlinjer (splines).
// (Strømlinjer, gyroide og Dubins-bane er tatt ut 21.12.2026: Curly likte dem ikke like godt. Koden ligger i designsystem/kilde/.)
import { coord, footer, paperBox, lang, dateIn } from './brand.js';
import { GRUNN } from './tokens.js';

export const MONSTRE = ['celler', 'steiner', 'bikube', 'turing'];   // 'hav' (havlinjer) kan tegnes, men er ikke valgbar: linjer traff ikke Curly (21.12.2026)
export const MONSTER_NAVN = { celler: 'Cells', steiner: 'Stones', bikube: 'Honeycomb', turing: 'Coral', hav: 'Sea lines' };
export const VEIER = ['grafitt', 'gronn', 'natt', 'sh', 'svart', 'is', 'sand', 'egen'];
export const VEI_NAVN = { grafitt: 'Graphite', gronn: 'Green on paper', natt: 'Night', sh: 'Black and white', svart: 'Black', is: 'Ice', sand: 'Sand', egen: 'Your colour' };
export const SKALA = { min: 0.5, max: 3, def: 1 };   // 0,5 = fint, 3 = helt nært

// ---------- Farger ----------
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const tilHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const blend = (a, b, t) => tilHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
function hsl(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return tilHex([0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))); }
// Fem toner fra lys til mørk. «Egen farge»: kunden velger bare fargetonen; metning og lyshet er låst, så det alltid blir rolig.
export function palett(vei, hue = 150) {
  const ramp = (lys, mork) => [0, 0.25, 0.5, 0.75, 1].map(t => blend(lys, mork, t));
  switch (vei) {
    case 'gronn': return { bg: GRUNN.papir, ink: '#2e3a2f', acc: GRUNN.rust, toner: ['#c3c9a6', '#9fae86', '#7a8d66', '#55684a', '#2e3a2f'] };
    case 'natt': return { bg: '#16233a', ink: '#d9c79c', acc: '#d4a95a', toner: ramp('#3a4660', '#e6d8b4') };
    case 'sh': return { bg: '#f6f5f1', ink: '#141414', acc: '#141414', toner: ramp('#c9c9c4', '#141414') };
    case 'svart': return { bg: '#141414', ink: '#f2f2ee', acc: '#f2f2ee', toner: ramp('#4a4a47', '#f2f2ee') };
    case 'is': return { bg: '#e4e8e6', ink: '#2f4b55', acc: GRUNN.rust, toner: ramp('#b9c6c6', '#2f4b55') };
    case 'sand': return { bg: '#e9e2d3', ink: '#5f5b53', acc: '#7f9170', toner: ramp('#cfc6b3', '#4f4b44') };
    case 'egen': { const h = ((+hue % 360) + 360) % 360; return { bg: hsl(h, 16, 91), ink: hsl(h, 26, 20), acc: GRUNN.rust, toner: ramp(hsl(h, 20, 74), hsl(h, 26, 20)) }; }
    default: return { bg: GRUNN.papir, ink: GRUNN.blekk, acc: GRUNN.rust, toner: ramp('#c6bfae', GRUNN.blekk) };
  }
}
const tone = (P, t) => P.toner[Math.max(0, Math.min(4, Math.round(t * 4)))];

// ---------- Felles ----------
const f = n => n.toFixed(1), R = Math.PI / 180, TAU = 2 * Math.PI;
const X0 = 40, X1 = 710, Y0 = 40, Y1 = 880;
const rng = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
const frø = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function glatt(a, r) { return a.map((_, i) => { let s = 0, n = 0; for (let j = i - r; j <= i + r; j++) if (a[j] != null) { s += a[j]; n++; } return n ? s / n : 0; }); }
// Vinddata → funksjoner av x: styrke 0..1 (glattet over en uke) og retning (radianer, vinden blåser mot).
function vindfelt({ wind, wdir }) {
  const n = wind.length, v = glatt(wind.map(x => x ?? 0), 3), vm = Math.max(...v) || 1, vr = glatt(v, 12), vrm = Math.max(...vr) || 1;
  const u = glatt(wdir.map((d, i) => -Math.sin((d ?? 0) * R) * (wind[i] ?? 0)), 5), w = glatt(wdir.map((d, i) => -Math.cos((d ?? 0) * R) * (wind[i] ?? 0)), 5);
  const at = (arr, x) => { const t = Math.max(0, Math.min(n - 1, (x - X0) / (X1 - X0) * n - 0.5)), i = Math.min(n - 2, Math.floor(t)), k = t - i; return arr[i] * (1 - k) + arr[i + 1] * k; };
  return { n, styrke: x => (at(v, x) / vm) ** 1.5, rolig: x => (at(vr, x) / vrm) ** 1.5, retning: x => Math.atan2(-at(w, x), at(u, x)), dagX: d => X0 + (d + 0.5) / n * (X1 - X0), v, vm };
}

// Voronoi med rutenett for naboer (raskt nok i nettleseren også for flere tusen celler).
function voronoi(pts, box) {
  const cs = 24, gx = Math.ceil((box[2] - box[0]) / cs) + 1, gy = Math.ceil((box[3] - box[1]) / cs) + 1, grid = Array.from({ length: gx * gy }, () => []);
  const gi = p => [Math.floor((p[0] - box[0]) / cs), Math.floor((p[1] - box[1]) / cs)];
  pts.forEach((p, i) => { const [a, b] = gi(p); grid[b * gx + a].push(i); });
  const klipp = (poly, a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], s = p => (p[0] - mx) * nx + (p[1] - my) * ny, o = [];
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], sp = s(p), sq = s(q); if (sp <= 0) o.push(p);
      if ((sp < 0) !== (sq < 0) && sp !== sq) { const t = sp / (sp - sq); o.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } return o; };
  return pts.map((a, i) => {
    const [ca, cb] = gi(a); let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], ring = 0, sett = new Set([i]);
    for (;;) { const nye = [];
      for (let y = cb - ring; y <= cb + ring; y++) for (let x = ca - ring; x <= ca + ring; x++) { if (Math.max(Math.abs(x - ca), Math.abs(y - cb)) !== ring || x < 0 || y < 0 || x >= gx || y >= gy) continue; for (const j of grid[y * gx + x]) if (!sett.has(j)) { sett.add(j); nye.push(j); } }
      nye.sort((p, q) => ((pts[p][0] - a[0]) ** 2 + (pts[p][1] - a[1]) ** 2) - ((pts[q][0] - a[0]) ** 2 + (pts[q][1] - a[1]) ** 2));
      for (const j of nye) { poly = klipp(poly, a, pts[j]); if (poly.length < 3) return poly; }
      const rmax = Math.sqrt(Math.max(...poly.map(p => (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2)));
      if (ring * cs >= 2 * rmax || ring > Math.max(gx, gy)) return poly; ring++; }
  });
}
function myk(poly, c, luft) {
  const p = poly.map(([x, y]) => { const dx = x - c[0], dy = y - c[1], d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - luft) / d; return [c[0] + dx * k, c[1] + dy * k]; });
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = p.length, m0 = mid(p[n - 1], p[0]);
  let d = `M${f(m0[0])} ${f(m0[1])}`; for (let i = 0; i < n; i++) { const m = mid(p[i], p[(i + 1) % n]); d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(m[0])} ${f(m[1])}`; } return d + 'Z';
}
const areal = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
function spline(p) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`; const P = i => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) { const [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
  return d;
}

// ---------- Mønstrene ----------
// Hvert mønster får (vindfelt V, palett P, skala k, rng r, kundens dag-x dx) og gir SVG-innhold for motivfeltet.
function celler(V, P, k, r, dx) {   // stille dager: store, rolige celler; stormdager: små og oppbrutte
  const pts = [], cs = 12, grid = new Map(), key = (x, y) => `${Math.floor(x / cs)},${Math.floor(y / cs)}`;
  const nær = (x, y, d) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const p of grid.get(`${Math.floor(x / cs) + a},${Math.floor(y / cs) + b}`) || []) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < d * d) return true; return false; };
  const maks = Math.round(1100 / (k * k));
  for (let n = 0; pts.length < maks && n < maks * 60; n++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), w = V.styrke(x);
    if (r() > 0.08 + 0.92 * w) continue; const d = k * (4 + 24 * (1 - w)); if (d < 24 && nær(x, y, d)) continue; if (d >= 24 && pts.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < d * d)) continue;
    pts.push([x, y]); const kk = key(x, y); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push([x, y]); }
  const cel = voronoi(pts, [X0, Y0, X1, Y1]), mal = [dx, (Y0 + Y1) / 2];
  const ia = pts.reduce((b, p, i) => (p[0] - mal[0]) ** 2 + (p[1] - mal[1]) ** 2 < (pts[b][0] - mal[0]) ** 2 + (pts[b][1] - mal[1]) ** 2 ? i : b, 0);
  return cel.map((c, i) => { if (c.length < 3) return ''; const a = areal(c), d = myk(c, pts[i], Math.min(3.2, 0.9 + Math.sqrt(a) * 0.06));
    return `<path d="${d}" fill="${i === ia ? P.acc : tone(P, 0.15 + 0.85 * V.styrke(pts[i][0]))}"/>`; }).join('');
}
function steiner(V, P, k, r, dx) {   // sirkelpakking: store steiner i stille vær, små i storm
  const c = [], cs = 20, grid = new Map(), out = [];
  const bucket = (x, y) => `${Math.floor(x / cs)},${Math.floor(y / cs)}`;
  for (let n = 0; n < 30000; n++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), w = V.styrke(x);
    let rr = Math.min(k * (5 + 26 * (1 - w)) * (0.6 + 0.4 * r()), x - X0, X1 - x, y - Y0, Y1 - y), span = Math.ceil((rr + 90 * k) / cs);
    for (let a = -span; a <= span && rr >= 1.4 * k; a++) for (let b = -span; b <= span; b++) for (const q of grid.get(`${Math.floor(x / cs) + a},${Math.floor(y / cs) + b}`) || []) { const d = Math.hypot(q[0] - x, q[1] - y) - q[2] - 1.6 * k; if (d < rr) rr = d; }
    if (rr < 1.4 * k) continue; const s = [x, y, rr]; c.push(s); const kk = bucket(x, y); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(s); }
  const avst = q => Math.hypot(q[0] - dx, q[1] - 460) + (q[2] < 5 * k ? 1e4 : 0), ia = c.reduce((b, q, i) => avst(q) < avst(c[b]) ? i : b, 0);   // en stein som er stor nok til å synes
  c.forEach(([x, y, rr], i) => out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${i === ia ? P.acc : tone(P, 0.15 + 0.85 * V.styrke(x))}"/>`));
  return out.join('');
}
function bikube(V, P, k, r, dx) {   // sekskanter som vokser og mørkner med vinden
  const s = 15 * k, hx = Math.sqrt(3) * s, o = []; let ia = -1, best = 1e9;
  for (let rad = 0, y = Y0 + s; y < Y1 - s * 0.5; rad++, y += 1.5 * s)
    for (let x = X0 + hx / 2 + (rad % 2 ? hx / 2 : 0); x < X1 - hx * 0.45; x += hx) { const w = V.styrke(x), sz = s * (0.35 + 0.6 * w);
      const d = Math.hypot(x - dx, y - 460); if (d < best) { best = d; ia = o.length; }
      o.push([x, y, sz, tone(P, 0.15 + 0.85 * w)]); }
  return o.map(([x, y, sz, c], i) => `<polygon points="${Array.from({ length: 6 }, (_, j) => { const a = (60 * j - 30) * R; return `${f(x + sz * Math.cos(a))},${f(y + sz * Math.sin(a))}`; }).join(' ')}" fill="${i === ia ? P.acc : c}"/>`).join('');
}
function hav(V, P, k, r, dx) {      // havlinjer: avstanden mellom linjene følger vinden, så stormene løfter havet
  const L = Math.round(64 / k), N = 60, xs = Array.from({ length: N }, (_, i) => X0 + i / (N - 1) * (X1 - X0)), o = [];
  const steg = x => (Y1 - Y0 - 30) / L * (0.22 + 0.78 * V.styrke(x));
  for (let j = 1; j <= L; j++) { const top = j === L;
    const pts = xs.map(x => [x, Y1 - j * steg(x) - 5 * Math.sin(V.retning(x) + j * 0.35) * V.styrke(x)]);
    o.push(`<path d="${spline(pts)}" fill="none" stroke="${top ? P.acc : tone(P, 0.2 + 0.8 * j / L)}" stroke-width="${top ? 2 : f(0.7 + 0.5 * k)}" stroke-linecap="round"/>`); }
  const y = Y1 - L * steg(dx) - 5 * Math.sin(V.retning(dx) + L * 0.35) * V.styrke(dx);
  o.push(`<circle cx="${f(dx)}" cy="${f(y)}" r="4.5" fill="${P.acc}"/>`);
  return o.join('');
}
// Turing-mønster (Gray-Scott reaksjon-diffusjon), samme matematikk som flekker og striper på dyr og koraller.
// Stille dager gir runde flekker, stormdager gir labyrint. Skala = hvor store figurene er. Tegnes som et bilde (PNG) i SVG-en.
async function turing(V, P, k, r, dx, { res = 2, iter = 6000 } = {}) {
  const W = X1 - X0, H = Y1 - Y0, bx = Math.max(80, Math.min(200, Math.round(150 / k))), by = Math.round(bx * H / W), m = Math.max(6, Math.round(bx / 8));
  const gx = bx + 2 * m, gy = by + 2 * m, n = gx * gy; let U = new Float32Array(n).fill(1), Vv = new Float32Array(n), U2 = new Float32Array(n), V2 = new Float32Array(n);
  for (let s = 0; s < n / 400; s++) { const x = 2 + Math.floor(r() * (gx - 5)), y = 2 + Math.floor(r() * (gy - 5));
    for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) { U[(y + b) * gx + x + a] = 0.5; Vv[(y + b) * gx + x + a] = 0.25; } }
  const Fk = new Float32Array(gx), Kk = new Float32Array(gx);
  for (let x = 0; x < gx; x++) { const w = V.rolig(X0 + Math.max(0, Math.min(bx - 1, x - m)) / (bx - 1) * W); Fk[x] = 0.037 * (1 - w) + 0.029 * w; Kk[x] = 0.064 * (1 - w) + 0.057 * w; }
  for (let it = 0; it < iter; it++) {
    for (let y = 0; y < gy; y++) { const yu = (y === 0 ? gy - 1 : y - 1) * gx, yd = (y === gy - 1 ? 0 : y + 1) * gx, yc = y * gx;
      for (let x = 0; x < gx; x++) { const xl = x === 0 ? gx - 1 : x - 1, xr = x === gx - 1 ? 0 : x + 1, i = yc + x, u = U[i], v = Vv[i], uvv = u * v * v;
        U2[i] = u + 0.16 * (U[yu + x] + U[yd + x] + U[yc + xl] + U[yc + xr] - 4 * u) - uvv + Fk[x] * (1 - u);
        V2[i] = v + 0.08 * (Vv[yu + x] + Vv[yd + x] + Vv[yc + xl] + Vv[yc + xr] - 4 * v) + uvv - (Fk[x] + Kk[x]) * v; } }
    [U, U2] = [U2, U]; [Vv, V2] = [V2, Vv]; }
  let vmax = 1e-6; for (let y = m; y < m + by; y++) for (let x = m; x < m + bx; x++) vmax = Math.max(vmax, Vv[y * gx + x]);
  const pw = Math.round(W * res), ph = Math.round(H * res), rgba = new Uint8Array(pw * ph * 4), ink = hex(P.toner[3]), lys = hex(P.toner[1]);
  for (let j = 0; j < ph; j++) { const fy = j / (ph - 1) * (by - 1), y0 = Math.min(by - 2, Math.floor(fy)), ty = fy - y0;
    for (let i = 0; i < pw; i++) { const fx = i / (pw - 1) * (bx - 1), x0 = Math.min(bx - 2, Math.floor(fx)), tx = fx - x0, b = (y0 + m) * gx + x0 + m;
      const v = ((Vv[b] * (1 - tx) + Vv[b + 1] * tx) * (1 - ty) + (Vv[b + gx] * (1 - tx) + Vv[b + gx + 1] * tx) * ty) / vmax;
      let a = Math.max(0, Math.min(1, (v - 0.32) / 0.12)); a = a * a * (3 - 2 * a);
      const w = V.rolig(X0 + i / res), c = w > 0.5 ? ink : ink.map((q, z) => q + (lys[z] - q) * (0.5 - w) * 1.2), o = (j * pw + i) * 4;
      rgba[o] = c[0]; rgba[o + 1] = c[1]; rgba[o + 2] = c[2]; rgba[o + 3] = a * 255; } }
  const uri = await pngRGBA(rgba, pw, ph);
  return `<image x="${X0}" y="${Y0}" width="${W}" height="${H}" preserveAspectRatio="none" href="${uri}"/><circle cx="${f(dx)}" cy="${Y0 - 14}" r="4.5" fill="${P.acc}"/>`;
}
// PNG uten bibliotek (RGBA), som i bolger.js men for rektangler.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const o = new Uint8Array(12 + data.length), dv = new DataView(o.buffer); dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i); o.set(data, 8); dv.setUint32(8 + data.length, crc(o.subarray(4, 8 + data.length))); return o; }
async function pngRGBA(rgba, w, h) {
  const raw = new Uint8Array(h * (w * 4 + 1)); for (let j = 0; j < h; j++) raw.set(rgba.subarray(j * w * 4, (j + 1) * w * 4), j * (w * 4 + 1) + 1);
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const ih = new Uint8Array(13), dv = new DataView(ih.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ih[8] = 8; ih[9] = 6;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))];
  let s = ''; for (const p of parts) for (let i = 0; i < p.length; i += 0x8000) s += String.fromCharCode.apply(null, p.subarray(i, i + 0x8000));
  return 'data:image/png;base64,' + btoa(s);
}
const TEGN = { celler, steiner, bikube, turing, hav };

// Skala fra bryteren (0,5–3), låst innenfor grensene.
export const skalaVal = v => { const x = Number(v); return Number.isFinite(x) ? Math.min(SKALA.max, Math.max(SKALA.min, Math.round(x * 20) / 20)) : SKALA.def; };
export const variantVal = v => { const x = parseInt(v, 10); return x >= 1 && x <= 9999 ? x : 1; };   // «New variant»: nytt frø, samme data
export const hueVal = v => { const x = Math.round(Number(v)); return Number.isFinite(x) ? ((x % 360) + 360) % 360 : 150; };

// data: {wind:[km/t per dag], wdir:[grader per dag]} for året datoen ligger i.
// res/iter gjelder bare Turing: lav i forhåndsvisningen, høy i trykkfilen.
export async function monstre({ monster = 'celler', skala = 1, farge = 'grafitt', hue = 150, place, lat, lon, date, data, navn = '', sprak = 'en', coords = true, size = '50x70', res = 1.5, iter = 5000, fx = null, variant = 1 }) {
  const m = MONSTRE.includes(monster) ? monster : 'celler', P = palett(VEIER.includes(farge) ? farge : 'grafitt', hueVal(hue)), k = skalaVal(skala);
  const [Y, M, D] = String(date).split('-').map(Number), dag = Math.round((Date.UTC(Y, M - 1, D) - Date.UTC(Y, 0, 1)) / 864e5);
  const V = vindfelt(data), dx = V.dagX(Math.max(0, Math.min(V.n - 1, dag))), nr = variantVal(variant), r = rng(frø(m, date, (+lat).toFixed(2), (+lon).toFixed(2), ...(nr > 1 ? [nr] : [])));   // variant 1 = samme bilde som før
  const raw = await TEGN[m](V, P, k, r, dx, { res, iter }), body = fx ? fx(raw, P) : raw,   // fx: valgfri etterbehandling av motivet (skisser av uttrykk, 21.12.2026)
    l = lang(sprak) ? sprak : 'en', n = String(navn || '').trim();
  const l1 = n || place, l2 = dateIn(l, Y, M, D), l3 = n ? (coords ? `${place} · ${coord(lat, lon)}` : place) : (coords ? coord(lat, lon) : null);
  const [vx, vw] = paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${P.bg}"/>${body}${footer(l1, l2, l3, P.ink)}</svg>`;
}
