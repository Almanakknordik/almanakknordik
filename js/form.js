// «Form»-steget (5.12.2026, inspirert av patturn.studio): skyvebrytere som lar kunden forme motivet selv.
// Settes inn etter fargesteget før konfig() kalles, så konfig.js leser bryterne som vanlige felt (lenke, ordre).
// Plakaten tegnes mens man drar. «Back to nature’s choice» setter alt tilbake til standard (samme bilde som før bryterne fantes).
import { FORM } from './formspec.js';
import { flyt, bryter, pynt } from './flyt.js';   // jevn tegning mens man drar (31.12.2026)
import { OPPSETT, OPPSETT_NAVN, MARG } from './layout.js';   // «Layout»-steget (5.12.2026)
const $=id=>document.getElementById(id);
const CSS=`.fm{display:grid;gap:12px}.fm .sl{display:grid;gap:2px}.fm .top{display:flex;justify-content:space-between;gap:8px;font-size:14px}
.fm .top label{margin:0}.fm output{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:14px}.fm small{color:var(--soft);font-size:13px;line-height:1.45}
.fm .nat{justify-self:start;min-height:44px;padding:0 16px;font:500 14px Inter,system-ui,sans-serif;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}
.fm .nat:hover{border-color:var(--ink)}`;
const show=(f,v)=>`${f.step<.1?(+v).toFixed(2).replace(/0$/,''):Math.round(v)}${f.unit?(f.unit==='×'||f.unit==='°'?f.unit:' '+f.unit):''}`;

// Små skisser av hver layout på knappene: papir, motiv (sirkel) og tekst (streker)
const IK={
  classic:'<circle cx="13" cy="13" r="7"/><path d="M8 27h10M9 30h8"/>',
  headline:'<path d="M5 5h16"/><circle cx="13" cy="17" r="6.5"/><path d="M9 31h8"/>',
  vertical:'<path d="M4 31V9M7 31V17"/><circle cx="16" cy="15" r="6.5"/>',
  quiet:'<circle cx="13" cy="15" r="8.5"/><path d="M8 31h10" stroke-width=".8"/>',
  gallery:'<rect x="3" y="3" width="20" height="27" fill="none" stroke-width=".7"/><circle cx="13" cy="13" r="6"/><path d="M9 25h8"/>',
  editorial:'<circle cx="13" cy="12" r="7"/><path d="M4 24h3M4 27h11M4 30h8"/>',
  museum:'<circle cx="13" cy="12" r="7"/><path d="M4 25h18" stroke-width=".7"/><path d="M4 29h7M16 28h6M17 31h5"/>',
  romantic:'<circle cx="13" cy="12" r="7"/><path d="M7 27c2-2 4 1 6-1s4 1 6-1"/><path d="M9 31h8"/>',
  statement:'<circle cx="13" cy="11" r="6"/><path d="M4 28h18" stroke-width="3"/>',
  orbit:'<circle cx="13" cy="12" r="6"/><path d="M5 20a9 9 0 0 0 16 0"/>',
};
const ikon=k=>`<svg viewBox="0 0 26 34" aria-hidden="true"><rect x=".5" y=".5" width="25" height="33" fill="none" stroke="currentColor" stroke-opacity=".35"/><g fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">${IK[k].replace(/<path /g,'<path fill="none" ')}</g></svg>`;
export function formSteg(product,{layout=true,search=location.search}={}){
  const spec=FORM[product]||[];
  document.head.insertAdjacentHTML('beforeend',`<style>${CSS}.fm .lay{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.fm .lay button{min-width:0;padding:6px 2px 5px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;line-height:1.1}.fm .lay svg{width:26px;height:36px;display:block}@media(max-width:420px){.fm .lay{grid-template-columns:repeat(4,1fr)}}</style>`);
  const Q=new URLSearchParams(search);
  const sliders=spec.length?`<fieldset class="fm" id="form-steg"><legend>3 · Shape it</legend>${spec.map(f=>`<div class="sl"><div class="top"><label for="${f.id}">${f.label}</label><output id="o-${f.id}"></output></div>
    <input type="range" id="${f.id}" min="${f.min}" max="${f.max}" step="${f.hel?.01:f.step}" data-def="${f.def}" value="${Q.get(f.id)??f.def}"><small>${f.help}</small></div>`).join('')}
    <button type="button" class="nat" id="form-nat">Back to nature’s choice</button></fieldset>`:'';
  const lay0=OPPSETT.includes(Q.get('lay'))?Q.get('lay'):'classic';
  const lay=layout?`<fieldset class="fm" id="layout-steg"><legend>4 · Layout</legend><input type="hidden" id="lay" value="${lay0}">
    <div class="seg lay" id="lay-seg">${OPPSETT.map(k=>`<button type="button" data-v="${k}" aria-pressed="${k===lay0}">${ikon(k)}${OPPSETT_NAVN[k]}</button>`).join('')}</div>
    <div class="sl"><div class="top"><label for="marg">Room around the motif</label><output id="o-marg"></output></div>
    <input type="range" id="marg" min="${MARG.min}" max="${MARG.max}" step="${MARG.step}" data-def="${MARG.def}" value="${Q.get('marg')??MARG.def}"><small>Smaller gives more paper around the motif, larger fills the sheet.</small></div></fieldset>`:'';
  const colour=[...document.querySelectorAll('#f > fieldset')].find(fs=>/colour|expression/i.test(fs.querySelector('legend')?.textContent||''));
  (colour||document.querySelector('#f > fieldset')).insertAdjacentHTML('afterend',sliders+lay);
  // De neste stegene får nye numre
  let n=0; for(const lg of document.querySelectorAll('#f > fieldset > legend')) if(/^\s*\d+\s*·/.test(lg.textContent)) lg.textContent=lg.textContent.replace(/^\s*\d+\s*·/,`${++n} ·`);
  const out=()=>{for(const f of spec) $(`o-${f.id}`).textContent=show(f,$(f.id).value); if(spec.length) $('form-nat').hidden=spec.every(f=>+$(f.id).value===f.def);
    if(layout) $('o-marg').textContent=`${Math.round(+$('marg').value*100)} %`;};
  out(); pynt(...spec.map(f=>$(f.id)),...(layout?[$('marg')]:[]));
  return {ids:[...spec.map(f=>f.id),...(layout?['lay','marg']:[])], wire:K=>{
    const tegn=flyt(()=>K.draw()), live=()=>{out(); tegn();};
    for(const f of spec){ const el=$(f.id); let sist=null;
      bryter(el,{drag:()=>{ if(f.hel){const v=Math.round(el.value); if(v===sist) return; sist=v;} live(); }, slipp:()=>{ if(f.hel) el.value=sist=Math.round(el.value); live(); }}); }
    if(spec.length) $('form-nat').addEventListener('click',()=>{for(const f of spec) $(f.id).value=f.def; out(); K.draw();});
    if(layout){ bryter($('marg'),{drag:live});
      $('lay-seg').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; $('lay').value=b.dataset.v;
        for(const x of $('lay-seg').children) x.setAttribute('aria-pressed',x===b); K.draw();}); }
  }};
}
