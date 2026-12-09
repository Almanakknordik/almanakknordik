// Place suggestions while you type (2.12.2026): a short list of real places and addresses under the field,
// so the customer picks the exact one instead of the first guess. Suggestions come from Photon (OpenStreetMap data,
// made for search-as-you-type); only the typed text is sent. Picking one stores its exact point (vaer.js remember),
// fills the field and runs the page's own lookup as if Enter was pressed.
// 9.12.2026: opts.local gir egne treff med en gang (de faste byene, fra første bokstav), forslag fra Photon kommer etter 3 bokstaver.
// opts.map legger en «Map»-knapp ved feltet (js/stedskart.js), opts.pick lar siden selv bestemme hva et valg gjør.
import { remember, tzFor } from './vaer.js';
import { openMap } from './stedskart.js';

const CSS = `
.sf{position:relative}
.sf-list{position:absolute;left:0;right:0;top:100%;z-index:60;margin:2px 0 0;padding:0;list-style:none;background:var(--bg,#f7f5f0);border:1px solid var(--ink,#1f1f1d);box-shadow:0 14px 28px -18px #0007;max-height:300px;overflow-y:auto}
.sf-list li{padding:10px 12px;cursor:pointer;font-size:15px;line-height:1.35;border-top:1px solid var(--line,#dcd8cf)}
.sf-list li:first-child{border-top:0}
.sf-list li small{display:block;font-size:12.5px;color:var(--soft,#66625b)}
.sf-list li[aria-selected=true],.sf-list li:hover{background:#ebe6dc}
.sf-list .sf-none{cursor:default;color:var(--soft,#66625b);font-size:14px}
.sf-list .sf-h{cursor:default;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--soft,#66625b);padding:8px 12px 4px;background:transparent!important}
.sf-list li.sf-map{color:var(--accink,#a5532f);font-weight:500}
.sf-row{display:flex;gap:6px;align-items:stretch}.sf-row .sf{flex:1;min-width:0}
.sf-kart{flex:none;display:flex;align-items:center;gap:6px;padding:0 12px;min-height:44px;border:1px solid var(--line,#d3c9b4);background:transparent;color:var(--ink,#1f1f1d);font:500 13px 'Inter',system-ui,sans-serif;cursor:pointer}
.sf-kart:hover{border-color:var(--ink,#1f1f1d)}.sf-kart svg{width:16px;height:16px}
`;
let styled = false;

const label = p => {
  const street = p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '';
  const main = street || p.name || p.city || '';
  const where = [street && p.name && p.name !== street && p.name !== p.street ? p.name : '', p.city !== main ? p.city : '', p.state && p.state !== p.city ? p.state : '', p.country]
    .filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  return { main, where: where.join(', ') };
};

async function suggest(q, signal) {
  const r = await fetch('https://photon.komoot.io/api/?limit=6&lang=en&q=' + encodeURIComponent(q), { signal });
  const seen = new Set(), out = [];
  for (const f of (await r.json()).features || []) {
    const p = f.properties || {}, [lon, lat] = f.geometry.coordinates, l = label(p);
    if (!l.main) continue;
    const text = l.where ? `${l.main}, ${l.where}` : l.main;
    if (seen.has(text)) continue; seen.add(text);
    out.push({ text, l, place: { name: l.main, lat: +lat.toFixed(4), lon: +lon.toFixed(4), found: text, street: !!p.street, town: p.city || '', tz: tzFor(p.countrycode, lon), query: text } });
  }
  return out;
}

// Attach the list to one text field. opts.exact=false: only fill in the text (the order form sends text, not a point).
// opts.onPick(item): called after a pick, for pages that act on a form submit rather than Enter.
export function stedsforslag(input, opts = {}) {
  if (!input || input.dataset.sf) return; input.dataset.sf = '1';
  if (!styled) { document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`); styled = true; }
  const wrap = document.createElement('div'); wrap.className = 'sf'; input.before(wrap); wrap.append(input);
  const list = document.createElement('ul'); list.className = 'sf-list'; list.hidden = true; list.setAttribute('role', 'listbox');
  list.id = (input.id || 'sf') + '-list'; wrap.append(list);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false');
  let items = [], at = -1, tm, ctl, quiet = false;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); at = -1; };
  const mark = () => { const lis = [...list.querySelectorAll('li[role=option]')]; lis.forEach((li, i) => li.setAttribute('aria-selected', i === at));
    if (lis[at]) { lis[at].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', lis[at].id); } };
  const MAP = { map: true, text: 'Pick on the map …' };
  const fill = it => { quiet = true; input.value = it.text; quiet = false; };
  const choose = i => {
    const it = items[i]; if (!it) return;
    if (it.map) { close(); return kart(); }
    close();
    if (opts.pick) { fill(it); opts.pick(it); return; }
    if (opts.exact !== false && it.place) remember(it.text, it.place);
    quiet = true; input.value = it.text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    quiet = false;
    opts.onPick?.(it);
  };
  const kart = () => openMap(opts.start?.(), it => { items = [it]; choose(0); }, input);
  if (opts.map) {
    const row = document.createElement('div'); row.className = 'sf-row'; wrap.before(row); row.append(wrap);
    row.insertAdjacentHTML('beforeend', '<button type="button" class="sf-kart" aria-label="Pick the place on a map"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1.5 3.5l4-1.5 5 2 4-1.5v10l-4 1.5-5-2-4 1.5z M5.5 2v10 M10.5 4v10"/></svg>Map</button>');
    row.lastElementChild.addEventListener('click', kart);
  }
  const render = (q, remote) => {
    const loc = opts.local ? opts.local(q) : [];
    items = [...loc, ...remote.filter(r => !loc.some(l => l.text === r.text || (l.text === r.l?.main && !r.l.where.includes(','))))];   // «Bergen» i lista, ikke en gang til som «Bergen, Norway»
    if (opts.map) items.push(MAP);
    let h = '', i = 0;
    for (const it of items) {
      if (it.head) h += `<li class="sf-h" role="presentation">${esc(it.head)}</li>`;
      h += `<li role="option" id="${list.id}-${i}" aria-selected="false"${it.map ? ' class="sf-map"' : ''}>${esc(it.l ? it.l.main : it.text)}${it.l?.where ? `<small>${esc(it.l.where)}</small>` : ''}</li>`; i++;
    }
    if (!loc.length && !remote.length && q.length >= 3) h = '<li class="sf-none" role="presentation">No match yet. Try a town, street or address.</li>' + h;
    list.innerHTML = h; at = -1;
    if (!h) { close(); return; }
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  const run = () => {
    clearTimeout(tm); const q = input.value.trim();
    if (q.length < 3) { ctl?.abort(); if (opts.local || opts.map) render(q, []); else close(); return; }
    if (opts.local) render(q, []);   // de faste stedene med en gang, Photon-treffene kommer etter
    tm = setTimeout(async () => {
      ctl?.abort(); ctl = new AbortController(); let r;
      try { r = await suggest(q, ctl.signal); } catch (e) { if (e.name !== 'AbortError' && !opts.local) close(); return; }
      if (input.value.trim() !== q) return;
      render(q, r);
    }, 220);
  };
  input.addEventListener('input', () => { if (!quiet) run(); });
  if (opts.local) input.addEventListener('focus', () => { input.select?.(); render('', []); });
  input.addEventListener('keydown', e => {
    if (quiet) return;
    if (list.hidden && e.key === 'ArrowDown' && (opts.local || opts.map)) { e.preventDefault(); run(); return; }
    if (e.key === 'Enter' && list.hidden && opts.onEnter) { e.preventDefault(); e.stopImmediatePropagation(); opts.onEnter(); return; }
    if (list.hidden || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); }
    else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); e.stopImmediatePropagation(); choose(at); }
    else if (e.key === 'Enter' && opts.onEnter) { e.preventDefault(); e.stopImmediatePropagation(); close(); opts.onEnter(); }
    else if (e.key === 'Escape') { close(); opts.onEscape?.(); }
  }, true);
  list.addEventListener('mousedown', e => { const li = e.target.closest('li[role=option]'); if (li) { e.preventDefault(); choose([...list.querySelectorAll('li[role=option]')].indexOf(li)); } });
  input.addEventListener('blur', () => setTimeout(() => { close(); opts.onBlur?.(); }, 150));
  return { open: run, kart };
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
