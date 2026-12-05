// «Form»-steget (5.12.2026, inspirert av patturn.studio): skyvebrytere som lar kunden forme motivet selv.
// Settes inn etter fargesteget før konfig() kalles, så konfig.js leser bryterne som vanlige felt (lenke, ordre).
// Plakaten tegnes mens man drar. «Back to nature’s choice» setter alt tilbake til standard (samme bilde som før bryterne fantes).
import { FORM } from './naturmatte.js';
const $=id=>document.getElementById(id);
const CSS=`.fm{display:grid;gap:12px}.fm .sl{display:grid;gap:2px}.fm .top{display:flex;justify-content:space-between;gap:8px;font-size:14px}
.fm .top label{margin:0}.fm output{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:14px}.fm small{color:var(--soft);font-size:13px;line-height:1.45}
.fm input[type=range]{width:100%;height:34px;padding:0;border:0;min-height:0;accent-color:#a5532f;background:transparent!important}
.fm .nat{justify-self:start;min-height:44px;padding:0 16px;font:500 14px Inter,system-ui,sans-serif;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}
.fm .nat:hover{border-color:var(--ink)}`;
const show=(f,v)=>`${f.step<1?(+v).toFixed(2).replace(/0$/,''):v}${f.unit?(f.unit==='×'||f.unit==='°'?f.unit:' '+f.unit):''}`;

export function formSteg(product){
  const spec=FORM[product]; if(!spec) return {ids:[], wire:()=>{}};
  document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
  const Q=new URLSearchParams(location.search);
  const html=`<fieldset class="fm" id="form-steg"><legend>3 · Shape it</legend>${spec.map(f=>`<div class="sl"><div class="top"><label for="${f.id}">${f.label}</label><output id="o-${f.id}"></output></div>
    <input type="range" id="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${Q.get(f.id)??f.def}"><small>${f.help}</small></div>`).join('')}
    <button type="button" class="nat" id="form-nat">Back to nature’s choice</button></fieldset>`;
  const colour=[...document.querySelectorAll('#f > fieldset')].find(fs=>/colour/i.test(fs.querySelector('legend')?.textContent||''));
  (colour||document.querySelector('#f > fieldset')).insertAdjacentHTML('afterend',html);
  // De neste stegene får ett nummer mer
  let n=0; for(const lg of document.querySelectorAll('#f > fieldset > legend')) if(/^\s*\d+\s*·/.test(lg.textContent)) lg.textContent=lg.textContent.replace(/^\s*\d+\s*·/,`${++n} ·`);
  const out=()=>{for(const f of spec) $(`o-${f.id}`).textContent=show(f,$(f.id).value); $('form-nat').hidden=spec.every(f=>+$(f.id).value===f.def);};
  out();
  return {ids:spec.map(f=>f.id), wire:K=>{
    let raf=0; const live=()=>{out(); if(!raf) raf=requestAnimationFrame(()=>{raf=0; K.draw();});};
    for(const f of spec){ $(f.id).addEventListener('input',live); }
    $('form-nat').addEventListener('click',()=>{for(const f of spec) $(f.id).value=f.def; out(); K.draw();});
  }};
}
