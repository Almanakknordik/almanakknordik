// Ett felt for stedet (9.12.2026, Curly: «forslag … med engang etter man har skrevet 3 bokstaver. Og at man kan åpne et kort»).
// Før: en nedtrekksliste med byer, og først etter «Another place or address …» et tekstfelt med forslag.
// Nå: ett søkefelt. Byene i lista vises med en gang man klikker (og filtreres fra første bokstav), adresser og steder
// fra hele verden kommer etter 3 bokstaver, og «Map» åpner et kart der man peker ut stedet.
// Sidens egen nedtrekksliste (#place) og adressefelt (#other) blir liggende skjult og styres herfra, så hver side
// tegner, lagrer lenken og bestiller akkurat som før.
import { stedsforslag } from './stedsforslag.js';
import { remember } from './vaer.js';
import { PLACES } from './konfig.js';

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a');

export function stedsvelger() {
  const sel = document.getElementById('place'), other = document.getElementById('other'), box = document.getElementById('other-box');
  if (!sel || sel.tagName !== 'SELECT' || !other || !box || sel.dataset.sv) return;
  sel.dataset.sv = '1';
  document.head.insertAdjacentHTML('beforeend', '<style>.sv-skjult{display:none!important}.sv label{display:block}</style>');
  const field = document.createElement('div'); field.className = 'sv';
  field.innerHTML = '<label for="sted">Place or address</label><input id="sted" type="text" placeholder="Start typing a town or an address" autocomplete="off" maxlength="80" spellcheck="false">';
  sel.before(field);
  sel.classList.add('sv-skjult'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  document.querySelector('label[for=place]')?.classList.add('sv-skjult');
  box.classList.add('sv-skjult');
  const inp = field.querySelector('input');

  // Det som er valgt nå, slik siden ser det
  const current = () => sel.value === '*' ? other.value.trim() : sel.value;
  const show = () => { if (document.activeElement !== inp) inp.value = current(); };
  let last = null;
  document.addEventListener('an:place', e => { last = e.detail; });
  const start = () => { if (last && Number.isFinite(last.lat)) return last; const p = PLACES.find(x => x[0] === sel.value); return p ? { lat: p[1], lon: p[2] } : null; };

  // Stedene i sidens egen liste, med gruppenavn som overskrift når feltet er tomt
  const opts = [...sel.querySelectorAll('option')].filter(o => o.value !== '*').map(o => ({ name: o.value || o.textContent, group: o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '' }));
  const local = q => {
    const n = norm(q.trim()), cur = current();
    if (!n || n === norm(cur)) { let g = null; return opts.map(o => { const it = { text: o.name, local: true }; if (o.group !== g) { g = o.group; if (g) it.head = g; } return it; }); }
    return opts.filter(o => norm(o.name).startsWith(n) || norm(o.name).includes(' ' + n))
      .slice(0, 6).map(o => ({ text: o.name, local: true }));
  };
  const setSel = v => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); };
  const choose = it => {
    if (it.local) { inp.value = it.text; setSel(it.text); return; }
    if (it.place) remember(it.text, it.place);
    other.value = it.text; inp.value = it.text; setSel('*');
  };
  stedsforslag(inp, {
    local, map: true, start, pick: choose,
    onEnter: () => { const q = inp.value.trim(); if (!q || q === current()) return;
      const hit = opts.find(o => norm(o.name) === norm(q)); if (hit) return choose({ text: hit.name, local: true });
      choose({ text: q }); },
    onEscape: () => { inp.value = current(); },
    onBlur: () => { inp.value = current(); },   // halvskrevet tekst skal ikke bli stående mens plakaten viser et annet sted
  });
  // Siden kan endre stedet selv (lenke, plakatbytte): følg med en stund etter start, og når sidens liste endres
  show(); sel.addEventListener('change', show);
  let n = 0; const iv = setInterval(() => { show(); if (++n > 12) clearInterval(iv); }, 250);
}
