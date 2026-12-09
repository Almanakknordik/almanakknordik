// «Pick on the map» (9.12.2026, Curly: «at man kan åpne et kort»): et kart i et vindu der kunden peker ut stedet sitt,
// eller trykker «Where I am now». Kartet er MapLibre (lagt i js/vendor, lastes først når vinduet åpnes) med fliser fra
// OpenFreeMap (gratis, uten nøkkel, også for bedrifter) i den rolige «positron»-stilen. Navnet på punktet slås opp hos
// Photon (samme tjeneste som forslagene mens man skriver). Bare punktet som velges sendes ut.
import { tzFor } from './vaer.js';

const CSS = `.sk{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:#1f1f1d99;padding:16px}
.sk[hidden]{display:none}
.sk-box{background:var(--bg,#efe8da);color:var(--ink,#34332f);width:min(760px,100%);height:min(640px,100%);display:grid;grid-template-rows:auto 1fr auto;box-shadow:0 30px 60px -30px #000a}
.sk-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--line,#d3c9b4)}
.sk-head b{font:300 22px/1.2 'Jost',system-ui,sans-serif}
.sk-x{background:transparent;border:0;font-size:26px;line-height:1;cursor:pointer;color:var(--ink,#34332f);min-height:44px;min-width:44px}
.sk-map{position:relative;min-height:0;background:#e9e6df}
.sk-map .sk-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:2;background:var(--bg,#efe8da);padding:6px 12px;font-size:13px;pointer-events:none;box-shadow:0 6px 14px -10px #0008}
.sk-foot{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 16px;border-top:1px solid var(--line,#d3c9b4)}
.sk-foot .sk-where{flex:1 1 220px;font-size:14px;line-height:1.4;min-width:0}
.sk-foot .sk-where small{display:block;color:var(--soft,#6b675e);font-size:12.5px}
.sk-foot button{min-height:46px;padding:0 18px;font:500 13px 'Inter',system-ui,sans-serif;cursor:pointer;border:1px solid var(--ink,#34332f)}
.sk-me{background:transparent;color:var(--ink,#34332f)}
.sk-ok{background:var(--ink,#34332f);color:var(--bg,#efe8da);letter-spacing:.12em;text-transform:uppercase}
.sk-ok:disabled{opacity:.4;cursor:default}
.sk-pin{width:22px;height:22px;border-radius:50%;background:#a5532f;border:3px solid #fff;box-shadow:0 2px 8px #0006}
@media(max-width:560px){.sk{padding:0}.sk-box{height:100%}}`;
const STYLE = 'https://tiles.openfreemap.org/styles/positron';
let lib, dlg, map, pin, picked = null, onPick = null, seq = 0;
const base = new URL('./vendor/maplibre/', import.meta.url);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function load() {
  if (lib) return lib;
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${new URL('maplibre-gl.css', base)}">`);
  return lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('maplibre-gl.js', base); s.onload = () => ok(window.maplibregl); s.onerror = no; document.head.append(s); });
}

// Navn på et punkt: gate/sted, by, land. Feiler oppslaget brukes koordinatene.
async function nameOf(lat, lon) {
  const fallback = { main: `${lat.toFixed(3)}° N, ${lon.toFixed(3)}° E`, where: '', cc: '' };
  try {
    const f = (await (await fetch(`https://photon.komoot.io/reverse?limit=1&lang=en&lat=${lat}&lon=${lon}`)).json()).features?.[0];
    if (!f) return fallback; const p = f.properties || {};
    const street = p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '';
    const town = p.city || p.town || p.village || p.district || p.county || '';
    const main = street || p.name || town || fallback.main;
    const where = [main !== town ? town : '', p.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
    return { main, where, cc: p.countrycode || '', town, street: !!street };
  } catch (_) { return fallback; }
}

function build() {
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  dlg = document.createElement('div'); dlg.className = 'sk'; dlg.hidden = true;
  dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'sk-t');
  dlg.innerHTML = `<div class="sk-box"><div class="sk-head"><b id="sk-t">Point to your place</b><button type="button" class="sk-x" aria-label="Close">×</button></div>
    <div class="sk-map"><div class="sk-hint">Tap the map where it happened</div></div>
    <div class="sk-foot"><div class="sk-where" aria-live="polite">Zoom in and tap a street, a house, a beach or a mountain top.</div>
    <button type="button" class="sk-me">Where I am now</button><button type="button" class="sk-ok" disabled>Use this place</button></div></div>`;
  document.body.append(dlg);
  const close = () => { dlg.hidden = true; document.body.style.overflow = ''; dlg._back?.focus(); };
  dlg.querySelector('.sk-x').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  dlg.querySelector('.sk-ok').addEventListener('click', () => { if (!picked) return; close(); onPick?.(picked); });
  dlg.querySelector('.sk-me').addEventListener('click', () => {
    const w = dlg.querySelector('.sk-where');
    if (!navigator.geolocation) { w.textContent = 'Your browser does not share its position. Tap the map instead.'; return; }
    w.textContent = 'Finding you …';
    navigator.geolocation.getCurrentPosition(p => { const { latitude: lat, longitude: lon } = p.coords; map?.flyTo({ center: [lon, lat], zoom: 14 }); choose(lat, lon); },
      () => { w.textContent = 'Could not find your position. Tap the map instead.'; }, { enableHighAccuracy: true, timeout: 10000 });
  });
  dlg._close = close;
}

async function choose(lat, lon) {
  lat = +lat.toFixed(4); lon = +lon.toFixed(4);
  const my = ++seq, w = dlg.querySelector('.sk-where'), ok = dlg.querySelector('.sk-ok');
  if (pin) pin.setLngLat([lon, lat]); else if (lib && map) { const el = document.createElement('div'); el.className = 'sk-pin'; pin = new (await lib).Marker({ element: el, draggable: true }).setLngLat([lon, lat]).addTo(map);
    pin.on('dragend', () => { const p = pin.getLngLat(); choose(p.lat, p.lng); }); }
  ok.disabled = true; w.textContent = 'Looking up the place …';
  const n = await nameOf(lat, lon); if (my !== seq) return;
  const text = n.where ? `${n.main}, ${n.where}` : n.main;
  picked = { text, l: { main: n.main, where: n.where }, place: { name: n.main, lat, lon, found: text, street: !!n.street, town: n.town || '', tz: tzFor(n.cc, lon), query: text } };
  w.innerHTML = `${esc(n.main)}${n.where ? `<small>${esc(n.where)}</small>` : ''}`; ok.disabled = false;
}

// Åpne kartet. start: {lat, lon} å begynne på (stedet som er valgt nå). done(item) får samme form som et forslag i lista.
export async function openMap(start, done, back) {
  if (!dlg) build();
  onPick = done; picked = null; seq++; dlg._back = back || document.activeElement;
  dlg.hidden = false; document.body.style.overflow = 'hidden';
  dlg.querySelector('.sk-ok').disabled = true;
  dlg.querySelector('.sk-where').textContent = 'Zoom in and tap a street, a house, a beach or a mountain top.';
  dlg.querySelector('.sk-x').focus();
  const c = [start?.lon ?? 10.75, start?.lat ?? 59.91];
  let ml; try { ml = await load(); } catch (_) { dlg.querySelector('.sk-where').textContent = 'The map could not load just now. Type the place instead.'; return; }
  if (!map) {
    map = new ml.Map({ container: dlg.querySelector('.sk-map'), style: STYLE, center: c, zoom: 10, attributionControl: { compact: true }, cooperativeGestures: false });
    map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    map.on('click', e => choose(e.lngLat.lat, e.lngLat.lng));
  } else { map.resize(); map.jumpTo({ center: c, zoom: 10 }); }
  if (pin) { pin.remove(); pin = null; }
}
