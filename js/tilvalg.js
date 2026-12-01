// Tilvalg i alle konfiguratorene (30.11.2026), lagt inn i siden av koden selv, så sidemalen ikke må endres:
//  1) Forklaringslinjen: én liten linje på engelsk nederst i kanten, på som standard, kan skjules. Kreditering lisensen krever står alltid.
//  2) Tilkjøp: eikeramme (natur, hvit, svart; ikke i 70×100) eller treoppheng, med forhåndsvisning av plakaten i valgt ramme.
// Bruk: const tv=tilvalg({pattern, onChange:draw}); svg=tv.decorate(svg, {place, year, date, ...}, size); tv.payload(); tv.label(); tv.price(cur,size,base)
import { withCredit } from './brand.js';
import { caption } from './captions.js';
import { ADDONS, addonPrice, available } from './tilkjop.js';
const $=id=>document.getElementById(id);
const WEATHER=['vindblomst','natten','regnogsol','snokrystall'];
const CSS=`
.frame{position:relative;transition:width .3s,padding .2s,background .2s}
.frame.a-none{background:transparent!important;padding:0!important;box-shadow:0 16px 30px -18px #0007,0 0 0 1px #0000000d}
.frame.a-frame{background:var(--fc)!important;padding:clamp(8px,1.5vw,15px)!important;box-shadow:inset 0 0 0 1px #00000018,inset 0 0 6px #0002,0 22px 40px -22px #0009}
.frame.a-frame.wood{background:linear-gradient(90deg,#c39f73,#d2b289 30%,#c8a67b 55%,#d6b88f 80%,#c4a174)!important}
.frame.a-frame.pp #poster{box-sizing:border-box;background:#f7f5f0;padding:10%;box-shadow:inset 0 0 0 1px #0000001a,inset 1px 1px 4px #0002}
.frame.a-hanger{background:transparent!important;padding:0!important;box-shadow:0 16px 30px -18px #0007;margin-top:9%}
.frame .bar,.frame .cord{display:none}
.frame.a-hanger .bar{display:block;position:absolute;left:-2.5%;right:-2.5%;height:clamp(7px,1.3vw,12px);background:var(--fc);border-radius:1px;box-shadow:0 2px 4px -1px #0005}
.frame.a-hanger.wood .bar{background:linear-gradient(180deg,#d6b88f,#c39f73)}
.frame.a-hanger.dark .bar{background:linear-gradient(180deg,#6a5241,#4f3b2d)}
.frame.a-hanger .bar.t{top:-5px} .frame.a-hanger .bar.b{bottom:-5px}
.frame.a-hanger .cord{display:block;position:absolute;left:30%;width:40%;top:-11%;height:11%}
.tv-p{font-size:13px;color:#6f6c64;margin:6px 0 0}
`;
export function tilvalg({pattern, onChange=()=>{}, legendNo=null, search=location.search}){
  const Q=new URLSearchParams(search);
  const S={expl:Q.get('fx')!=='0', kind:'none', frame:'eik', size:'50x70'};
  const a=Q.get('ramme'); if(ADDONS[a]&&a!=='ingen'){ if(ADDONS[a].group==='frame'){S.kind='frame';S.frame=a;} else S.kind='hanger'; }
  const key=()=>S.kind==='frame'?S.frame:S.kind==='hanger'?'heng-eik':'ingen';
  // 1) forklaringslinje, under «Show coordinates»
  document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
  $('coords').closest('label').insertAdjacentHTML('afterend',`<label class="chk"><input type="checkbox" id="expl"${S.expl?' checked':''}> Short explanation at the bottom edge</label>`);
  $('expl').addEventListener('change',()=>{S.expl=$('expl').checked;onChange();});
  // 2) tilkjøp, som eget steg etter størrelse
  const zf=$('z').closest('fieldset'), n=legendNo??((parseInt(zf.querySelector('legend').textContent,10)||0)+1);
  const seg=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
  zf.insertAdjacentHTML('afterend',`<fieldset id="tv"><legend>${n} · Frame or hanger</legend>
    ${seg('tv-kind',[['none','Poster only'],['frame','Frame'],['hanger','Hanger']],S.kind)}
    <div id="tv-frame" style="margin-top:10px">${seg('tv-fc',[['eik','Natural oak'],['hvit','White'],['svart','Black']],S.frame)}</div>
    <p class="tv-p" id="tv-p"></p></fieldset>`);
  const fr=$('frame'); fr.insertAdjacentHTML('afterbegin','<i class="bar t"></i><i class="bar b"></i><svg class="cord" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="0,30 50,1 100,30" fill="none" stroke="#3d3b36" stroke-width="1.2" vector-effect="non-scaling-stroke"/><circle cx="50" cy="2" r="1.6" fill="#3d3b36"/></svg>');
  const bind=(id,k)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; S[k]=b.dataset.v; sync(); onChange();});
  bind('tv-kind','kind'); bind('tv-fc','frame');
  function sync(){
    const noFrame=S.size==='70x100'; if(noFrame&&S.kind==='frame') S.kind='none';   // ingen ramme i 70×100
    const fb=$('tv-kind').querySelector('[data-v="frame"]'); fb.disabled=noFrame; fb.title=noFrame?'Frames come in 30×40 and 50×70':''; fb.style.opacity=noFrame?.4:'';
    for(const [id,k] of [['tv-kind','kind'],['tv-fc','frame']]) for(const x of $(id).children) x.setAttribute('aria-pressed',x.dataset.v===S[k]);
    $('tv-frame').classList.toggle('hide',S.kind!=='frame');
    const A=ADDONS[key()];
    fr.classList.remove('a-none','a-frame','a-hanger','wood','dark','pp');
    fr.classList.add('a-'+S.kind); if(A.color) fr.style.setProperty('--fc',A.color);
    if(key()==='eik'||key()==='heng-eik') fr.classList.add('wood');
  }
  sync();
  return {S, key,
    decorate:(svg,args,size)=>withCredit(svg,{caption:S.expl?caption(pattern,args):'', tide:pattern==='tidevann', weather:WEATHER.includes(pattern),
                                              align:pattern==='vindblomst'&&args.style==='5'?'end':'middle', size}),
    // tilkjøpets pris i hele enheter (base = plakatens pris), 0 for bare plakat, null når den ikke kan bestilles
    price:(cur,size,base)=>{if(S.size!==size){S.size=size;sync();} return addonPrice(cur,key(),size,base);},
    label:()=>key()==='ingen'?'unframed':ADDONS[key()].name.toLowerCase(),
    note:(cur,size,money,base)=>{if(S.size!==size){S.size=size;sync();} const p=addonPrice(cur,key(),size,base), n=ADDONS[key()].name;
      $('tv-p').textContent=key()==='ingen'?(size==='70x100'?'Fits standard frames. In 70×100 we offer a wooden hanger.':'Fits standard frames.')
        :p==null?`${n}: price to come in this currency.`:key()==='heng-eik'?`${n}: + ${money(cur,p)}. Oak rails top and bottom, with a cord.`:`${n}: ${money(cur,base+p)} for poster and frame, ready to hang.`;},
    payload:()=>({forklaring:S.expl, tilkjop:key()}),
    query:q=>{if(!S.expl) q.set('fx','0'); if(key()!=='ingen') q.set('ramme',key());}};
}
