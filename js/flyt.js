// Jevne skyvebrytere (31.12.2026). Felles for «Shape it», «Layout», datobryterne og bølgesiden.
//  · flyt(tegn): kall så ofte du vil mens kunden drar. Plakaten tegnes høyst én gang per bilde, aldri to ganger samtidig, og en tung
//    plakat får en pause etter seg, så selve bryteren alltid følger fingeren. Den siste verdien blir alltid tegnet.
//  · drar(): sant mens fingeren er nede på en bryter. Da kan tunge motiver tegnes litt grovere (rask) til kunden slipper.
//  · bryter(input, …): binder en skyvebryter til dette.
//  · senere(fn): lenken i adressefeltet lagres når det har vært stille litt. Safari stopper ved 100 lagringer på 30 sekunder,
//    og da ble lenken kunden deler, stående på en gammel plakat. lagreNaa() kjøres før deling, bestilling og plakatbytte.
let nede = 0;
export const drar = () => nede > 0;
const bilde = () => new Promise(r => { let ferdig = false; const f = () => { if (!ferdig) { ferdig = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 200); });   // setTimeout: fanen kan ligge i bakgrunnen
export function flyt(tegn) {
  let gaar = false, igjen = false;
  const loop = async () => {
    gaar = true; await bilde();
    do { igjen = false; const t = performance.now();
      try { await tegn(); } catch (e) { console.error(e); }
      await bilde(); const tid = performance.now() - t;
      if (igjen && tid > 45) { await new Promise(r => setTimeout(r, Math.min(120, tid * .6))); await bilde(); }
    } while (igjen);
    gaar = false;
  };
  return () => { igjen = true; if (!gaar) loop(); };
}
export function bryter(input, { drag, slipp }) {
  let paa = false;
  input.addEventListener('input', () => { if (!paa) { paa = true; nede++; } drag(); });
  const ferdig = () => { if (paa) { paa = false; nede--; } (slipp || drag)(); };
  input.addEventListener('change', ferdig);
  // Slipper kunden på samme verdi som de begynte, kommer det ingen «change»
  for (const n of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur']) input.addEventListener(n, () => setTimeout(() => { if (paa) ferdig(); }, 0));
}
let tm = 0, vent = null;
export const senere = fn => { vent = fn; clearTimeout(tm); tm = setTimeout(lagreNaa, 350); };
export function lagreNaa() { clearTimeout(tm); const f = vent; vent = null; f?.(); }
addEventListener('pagehide', lagreNaa);

// Bryternes utseende: tynn linje og en rund knapp på 28 px som er lett å treffe med tommelen, lik i alle nettlesere.
export const BRYTER_CSS = `
input[type=range].br{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;min-height:0;margin:0;padding:0;border:0;background:transparent!important;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
input[type=range].br::-webkit-slider-runnable-track{height:3px;background:var(--line,#dcd8cf);border-radius:2px}
input[type=range].br::-moz-range-track{height:3px;background:var(--line,#dcd8cf);border-radius:2px}
input[type=range].br::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;margin-top:-12.5px;border:0;border-radius:50%;background:#a5532f;box-shadow:0 0 0 4px var(--bg,#f7f5f0)}
input[type=range].br::-moz-range-thumb{width:28px;height:28px;border:0;border-radius:50%;background:#a5532f;box-shadow:0 0 0 4px var(--bg,#f7f5f0)}
input[type=range].br:focus-visible{outline:0}
input[type=range].br:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px var(--bg,#f7f5f0),0 0 0 6px #a5532f}
input[type=range].br:focus-visible::-moz-range-thumb{box-shadow:0 0 0 3px var(--bg,#f7f5f0),0 0 0 6px #a5532f}`;
let stil = false;
export function pynt(...inputs) { if (!stil) { stil = true; document.head.insertAdjacentHTML('beforeend', `<style>${BRYTER_CSS}</style>`); } for (const i of inputs) i.classList.add('br'); }
