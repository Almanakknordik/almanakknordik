// «Slide through time» (9.12.2026, Curly: «gøre dato velger til sliders … at previewen oppdaterer sig»).
// Under hvert datofelt i konfiguratoren: en skyvebryter for året og en for dagen i året (med månedsmerker),
// så kunden kan dra seg gjennom tiden og se plakaten endre seg mens man drar. Datofeltet blir stående for å skrive en eksakt dato.
// Bryterne skriver bare til datofeltet og sender «change», slik at hver side tegner på sin egen måte (konfig.js, sidenes egne skript).
const CSS = `.ds{display:grid;gap:4px;margin-top:10px}
.ds .ds-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.ds .ds-top b{font:300 21px/1.2 'Jost',system-ui,sans-serif;letter-spacing:.01em}
.ds .ds-top span{font-size:12.5px;color:var(--soft)}
.ds .ds-sl{display:grid;grid-template-columns:44px 1fr;align-items:center;gap:8px;font-size:12.5px;color:var(--soft)}
.ds input[type=range]{width:100%;height:34px;padding:0;border:0;min-height:0;accent-color:#a5532f;background:transparent!important}
.ds .ds-m{display:grid;grid-template-columns:repeat(12,1fr);margin:-8px 0 0 52px;font-size:10.5px;letter-spacing:.06em;color:var(--soft);user-select:none}
.ds .ds-m i{font-style:normal;text-align:left;border-left:1px solid var(--line);padding-left:3px;cursor:pointer}
.ds .ds-m i:hover{color:var(--ink)}
@media(max-width:560px){.ds .ds-top span{display:none}.ds .ds-top b{font-size:19px}}`;
const MND = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAG = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const len = y => leap(y) ? 366 : 365;
const pad = n => String(n).padStart(2, '0');
const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const doy = d => Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
const fromDoy = (y, n) => new Date(Date.UTC(y, 0, Math.min(n, len(y))));
let styled = false, nr = 0;

// opts.live=false: tegn først når kunden slipper (tunge plakater, f.eks. Snow Crystal); teksten oppdateres likevel mens man drar.
export function datoSlider(input, { live = true } = {}) {
  if (!input || input.dataset.ds) return; input.dataset.ds = '1';
  if (!styled) { document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`); styled = true; }
  const id = 'ds' + ++nr, today = new Date();
  const y0 = (parse(input.min) || new Date(Date.UTC(1900, 0, 1))).getUTCFullYear();
  const y1 = (parse(input.max) || new Date(Date.UTC(today.getFullYear() + 2, 11, 31))).getUTCFullYear();
  const box = document.createElement('div'); box.className = 'ds';
  box.innerHTML = `<div class="ds-top"><b id="${id}-t" aria-live="polite"></b><span>Drag to move through time</span></div>
    <div class="ds-sl"><label for="${id}-y">Year</label><input type="range" id="${id}-y" min="${y0}" max="${y1}" step="1"></div>
    <div class="ds-sl"><label for="${id}-d">Day</label><input type="range" id="${id}-d" min="1" max="366" step="1"></div>
    <div class="ds-m" aria-hidden="true">${MND.map((m, i) => `<i data-m="${i}">${m.slice(0, 1)}</i>`).join('')}</div>`;
  (input.closest('.row') || input.parentElement).after(box);
  const yr = box.querySelector(`#${id}-y`), dy = box.querySelector(`#${id}-d`), t = box.querySelector(`#${id}-t`);
  const lo = parse(input.min), hi = parse(input.max);
  const clamp = d => lo && d < lo ? lo : hi && d > hi ? hi : d;
  const show = d => { t.textContent = `${DAG[d.getUTCDay()]} ${d.getUTCDate()} ${MND[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    dy.setAttribute('aria-valuetext', `${d.getUTCDate()} ${MND[d.getUTCMonth()]}`); yr.setAttribute('aria-valuetext', String(d.getUTCFullYear())); };
  const sync = () => { const d = parse(input.value); if (!d) { t.textContent = 'Choose a date'; return; }
    yr.value = d.getUTCFullYear(); dy.max = len(d.getUTCFullYear()); dy.value = doy(d); show(d); };
  // Skriv til datofeltet og la siden tegne. Mens man drar: høyst ett kall per bilde (rAF) og minst 90 ms imellom.
  let raf = 0, last = 0;
  const fire = () => input.dispatchEvent(new Event('change', { bubbles: true }));
  const set = (final) => {
    const y = +yr.value; dy.max = len(y); const d = clamp(fromDoy(y, +dy.value));
    if (iso(d) !== input.value) { input.value = iso(d); input.dispatchEvent(new Event('input', { bubbles: true })); }
    show(d);
    if (final || !live) { if (final) { cancelAnimationFrame(raf); raf = 0; fire(); } return; }
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; const now = performance.now();
      if (now - last < 90) { raf = requestAnimationFrame(() => { raf = 0; last = performance.now(); fire(); }); return; }
      last = now; fire(); });
  };
  for (const r of [yr, dy]) { r.addEventListener('input', () => set(false)); r.addEventListener('change', () => set(true)); }
  box.querySelector('.ds-m').addEventListener('click', e => { const m = e.target.closest('i'); if (!m) return;
    const y = +yr.value || today.getFullYear(); const d = parse(input.value);
    dy.value = doy(new Date(Date.UTC(y, +m.dataset.m, d ? Math.min(d.getUTCDate(), 28) : 1))); set(true); });
  input.addEventListener('change', sync); input.addEventListener('input', sync);
  // Siden kan sette datoen selv (eksempeldag, lenke, plakatbytte) uten å sende hendelser: følg med en stund etter start.
  sync(); let n = 0; const iv = setInterval(() => { if (document.activeElement !== yr && document.activeElement !== dy) sync(); if (++n > 20) clearInterval(iv); }, 250);
  return { sync };
}

// Alle datofelt i konfiguratorskjemaet. Tunge sider tegner først når man slipper.
export function datoSlidere(form = document.getElementById('f')) {
  if (!form) return;
  const heavy = /snow-crystal|wind-flower/.test(location.pathname);
  for (const el of form.querySelectorAll('input[type=date]')) datoSlider(el, { live: !heavy });
}
