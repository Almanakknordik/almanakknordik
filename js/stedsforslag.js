// Place suggestions while you type (2.12.2026): a short list of real places and addresses under the field,
// so the customer picks the exact one instead of the first guess. Suggestions come from Photon (OpenStreetMap data,
// made for search-as-you-type); only the typed text is sent. Picking one stores its exact point (vaer.js remember),
// fills the field and runs the page's own lookup as if Enter was pressed.
import { remember, tzFor } from './vaer.js';

const CSS = `
.sf{position:relative}
.sf-list{position:absolute;left:0;right:0;top:100%;z-index:60;margin:2px 0 0;padding:0;list-style:none;background:var(--bg,#f7f5f0);border:1px solid var(--ink,#1f1f1d);box-shadow:0 14px 28px -18px #0007;max-height:300px;overflow-y:auto}
.sf-list li{padding:10px 12px;cursor:pointer;font-size:15px;line-height:1.35;border-top:1px solid var(--line,#dcd8cf)}
.sf-list li:first-child{border-top:0}
.sf-list li small{display:block;font-size:12.5px;color:var(--soft,#66625b)}
.sf-list li[aria-selected=true],.sf-list li:hover{background:#ebe6dc}
.sf-list .sf-none{cursor:default;color:var(--soft,#66625b);font-size:14px}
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
  const mark = () => [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === at));
  const choose = i => {
    const it = items[i]; if (!it) return;
    if (opts.exact !== false) remember(it.text, it.place);
    quiet = true; input.value = it.text; close();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    quiet = false;
    opts.onPick?.(it);
  };
  input.addEventListener('input', () => {
    if (quiet) return;
    clearTimeout(tm); const q = input.value.trim();
    if (q.length < 3) { close(); return; }
    tm = setTimeout(async () => {
      ctl?.abort(); ctl = new AbortController();
      try { items = await suggest(q, ctl.signal); } catch (e) { if (e.name !== 'AbortError') close(); return; }
      if (input.value.trim() !== q) return;
      list.innerHTML = items.length
        ? items.map((it, i) => `<li role="option" id="${list.id}-${i}" aria-selected="false">${esc(it.l.main)}${it.l.where ? `<small>${esc(it.l.where)}</small>` : ''}</li>`).join('')
        : '<li class="sf-none">No match yet. Try a town, street or address.</li>';
      at = -1; list.hidden = false; input.setAttribute('aria-expanded', 'true');
    }, 250);
  });
  input.addEventListener('keydown', e => {
    if (quiet || list.hidden || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); }
    else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); e.stopImmediatePropagation(); choose(at); }
    else if (e.key === 'Escape') close();
  }, true);
  list.addEventListener('mousedown', e => { const li = e.target.closest('li[role=option]'); if (li) { e.preventDefault(); choose([...list.children].indexOf(li)); } });
  input.addEventListener('blur', () => setTimeout(close, 150));
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
