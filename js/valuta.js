// Valuta på sidene som ikke bruker konfig.js (Our Day og Wind Flower), 31.12.2026: før viste de NOK, mens kassen tok betalt i valutaen til
// landet kunden handler fra. Nå er valget det samme som på de andre plakatene, og kassen får beskjed om nøyaktig den prisen siden viser.
import { PRICES, money, curFromLang, PRIS } from './konfig.js';
const TIER = { '30x40': 's', '50x70': 'l', '70x100': 'xl' }, $ = id => document.getElementById(id);
export function valuta({ search = location.search, onChange = () => {} } = {}) {
  const qc = new URLSearchParams(search).get('valuta'); let cur = PRICES[qc] ? qc : curFromLang(), valgt = false;
  const html = '<div class="cur"><label for="cur">Currency</label><select id="cur"><option value="nok">NOK</option><option value="sek">SEK</option><option value="dkk">DKK</option><option value="eur">EUR</option></select></div>';
  const mer = document.querySelector('.more-opt > div'); if (mer) mer.insertAdjacentHTML('beforeend', html); else $('z').insertAdjacentHTML('afterend', html);
  const V = { get cur() { return cur; }, base: z => PRICES[cur][TIER[z]], money: (c, v) => money(c, v),
    total: (tv, z) => { const p = V.base(z), ap = tv ? tv.price(cur, z, p) : 0; return ap == null ? `${money(cur, p)} + ${tv.label()}` : money(cur, p + ap); },
    query: q => q.set('valuta', cur) };
  const merk = () => { $('cur').value = cur; for (const b of $('z').children) { const s = b.querySelector('small'); if (s) s.textContent = money(cur, V.base(b.dataset.v || b.dataset.z)); } };
  const sett = c => { cur = c; merk(); onChange(); };
  $('cur').addEventListener('change', () => { valgt = true; sett($('cur').value); });
  if (!PRICES[qc]) fetch(PRIS).then(r => r.json()).then(j => { if (PRICES[j.currency] && !valgt && j.currency !== cur) sett(j.currency); }).catch(() => {});
  merk(); return V;
}
