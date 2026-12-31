// Dyrker snøkrystallen i en egen tråd (31.12.2026), så siden ikke fryser mens den vokser. Samme regnestykke som trykket (naturmatte.js).
// Kjøres både som modul på siden (dyrk) og som selve tråden (self uten document).
import { crystalParams, reiter, reiterKlar, reiterInn } from './naturmatte.js';
let traad = null, nr = 0; const venter = new Map();
if (typeof document === 'undefined') self.onmessage = e => { const { id, temp } = e.data, { beta, gamma } = crystalParams(temp); self.postMessage({ id, R: reiter(beta, gamma) }); };
export async function dyrk(temp) {
  if (reiterKlar(temp)) return;
  try {
    if (!traad) { traad = new Worker(new URL('./krystall.js', import.meta.url), { type: 'module' });
      traad.onmessage = e => { venter.get(e.data.id)?.ok(e.data.R); venter.delete(e.data.id); };
      traad.onerror = () => { for (const v of venter.values()) v.feil(new Error('traad')); venter.clear(); }; }
    const id = ++nr;
    reiterInn(temp, await new Promise((ok, feil) => { venter.set(id, { ok, feil }); traad.postMessage({ id, temp }); }));
  } catch (_) { /* gammel nettleser: tegningen dyrker krystallen selv, som før */ }
}
