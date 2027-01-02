// Tilvalg i alle konfiguratorene (30.11.2026), lagt inn i siden av koden selv, så sidemalen ikke må endres:
//  1) Forklaringslinjen: én liten linje på engelsk nederst i kanten. Av som standard fra 8.12.2026 (før på), kan velges til. Kreditering lisensen krever står alltid.
//  2) Tilkjøp: eikeramme (natur, hvit, svart; ikke i 70×100) eller treoppheng, med forhåndsvisning av plakaten i valgt ramme.
// Bruk: const tv=tilvalg({pattern, onChange:draw}); svg=tv.decorate(svg, {place, year, date, ...}, size); tv.payload(); tv.label(); tv.price(cur,size,base)
import { withCredit, LINE_MAX } from './brand.js';
import { caption } from './captions.js';
import { ADDONS, addonPrice, available } from './tilkjop.js';
import { giftCard, cleanCode } from './gavekort.js';
import { visning } from './visning.js';
import { tekst, tekstVal, TEKST, TEKST_NAVN } from './layout.js';   // tekst på plakaten, bare datoen som standard (8.12.2026)   // ramme, papir, skygge og rom i riktig skala (2.12.2026)
const $=id=>document.getElementById(id);
const WEATHER=['vindblomst','natten','regnogsol','snokrystall'];
const CSS=`
.tv-p{font-size:13px;color:#6f6c64;margin:6px 0 0}
#f.giftmode > fieldset:not(.keep), #f.giftmode .more-opt{display:none!important}
#gift-prev{display:none;width:min(100%,380px)} #gift-prev svg{display:block;width:100%;height:auto;box-shadow:0 16px 30px -18px #0007}
.wall.giftmode #frame{display:none!important} .wall.giftmode #gift-prev{display:block}
@media(max-width:760px){.wall.giftmode #gift-prev{width:auto;height:100%}.wall.giftmode #gift-prev svg{height:100%;width:auto}}
#tv-gift textarea{width:100%;font:16px 'Inter',system-ui,sans-serif;padding:11px 12px;border:1px solid var(--line);background:transparent;color:var(--ink);min-height:84px;resize:vertical}
.gave-banner{border:1px solid var(--acc);padding:12px 14px;font-size:15px}
/* innløsning av gavekort: plakat, størrelse og ramme er betalt og kan ikke byttes, så valgene og prisen vises ikke (2.1.2027) */
body.innlost :is(.pickwrap,#tv,fieldset:has(>#z),.cur){display:none}
body.innlost #sum-p{font-size:0}body.innlost #sum-p::after{content:'Paid with your gift card';font:400 15px 'Inter',system-ui,sans-serif}
`;
export function tilvalg({pattern, onChange=()=>{}, legendNo=null, search=location.search}){
  const Q=new URLSearchParams(search);
  const S={expl:Q.get('fx')==='1', tekst:tekstVal(Q.get('tekst')), kind:'none', frame:'eik', size:'50x70', line:(Q.get('linje')||'').slice(0,LINE_MAX),
           who:Q.get('hvem')==='kort'?'card':'me', redeem:Q.get('gave')?cleanCode(Q.get('gave')):''};
  const a=Q.get('ramme'); if(ADDONS[a]&&a!=='ingen'){ if(ADDONS[a].group==='frame'){S.kind='frame';S.frame=a;} else S.kind='hanger'; }
  const key=()=>S.kind==='frame'?S.frame:S.kind==='hanger'?'heng-eik':'ingen';
  // 1) forklaringslinje, under «Show coordinates»
  document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
  $('coords').closest('label').insertAdjacentHTML('afterend',`<label class="chk"><input type="checkbox" id="expl"${S.expl?' checked':''}> Short explanation at the bottom edge</label>`);
  $('expl').addEventListener('change',()=>{S.expl=$('expl').checked;onChange();});
  // 3) kundens egen linje (2.12.2026): det ene kreative valget, rett etter første steg
  const first=document.querySelector('#f > fieldset');
  const EX={lysbaner:'Every full moon of your life',bolger:'Where it all began',natten:'For Ella, who made us parents',dagen:'Where it all began',solspiral:'Our first spring here',lyskart:'Always in our light',tidevann:'Where the sea met us',snokrystall:'The day you came',fullmaaner:'Our first year together',vindblomst:'The year we sailed',solensbuer:'The year we built the cabin'};
  first?.insertAdjacentHTML('afterend',`<fieldset id="tv-line"><legend>2 · Your words</legend>
    <label>Text on the poster</label>
    <div class="seg" id="tv-tekst">${TEKST.map(v=>`<button type="button" data-v="${v}" aria-pressed="${v===S.tekst}">${TEKST_NAVN[v]}</button>`).join('')}</div>
    <p class="tv-p" id="tv-tekst-p" style="margin-bottom:12px"></p>
    <label for="linje">A line of your own <span class="opt">(optional)</span></label>
    <input id="linje" maxlength="${LINE_MAX}" autocomplete="off" placeholder="e.g. ${EX[pattern]||'Where it all began'}" value="${S.line.replace(/"/g,'&quot;')}">
    <p class="tv-p">It sits just above the text at the bottom, in the same calm letters. Up to ${LINE_MAX} characters.</p></fieldset>`);
  const tekstSync=()=>{ for(const x of $('tv-tekst').children) x.setAttribute('aria-pressed',x.dataset.v===S.tekst);
    $('tv-tekst-p').textContent=S.tekst==='alt'?'Name, date, place and coordinates, set by the layout you choose.':'Calm and quiet. Add more whenever you like.';
    const cl=$('coords')?.closest('label'); if(cl){cl.style.opacity=S.tekst==='alt'?'':.45; cl.title=S.tekst==='alt'?'':'Coordinates show with Full text';} };
  $('tv-tekst')?.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; S.tekst=b.dataset.v; tekstSync(); onChange();});
  tekstSync();
  let lt; $('linje')?.addEventListener('input',()=>{S.line=$('linje').value.slice(0,LINE_MAX); clearTimeout(lt); lt=setTimeout(onChange,200);});
  // 4) gave (2.12.2026): «Jeg lager den» eller gavekort der mottakeren lager den selv. Med en kode fra et gavekort: allerede betalt.
  const form=$('f'), wall=document.querySelector('.wall');
  if(S.redeem){
    document.body.classList.add('innlost');
    form.insertAdjacentHTML('afterbegin',`<p class="gave-banner"><b>Gift card ${S.redeem}</b><br>This poster is already paid for. Design it, then press Order and give the address it should go to.</p>`);
  } else {
    form.insertAdjacentHTML('afterbegin',`<fieldset id="tv-who" class="keep"><legend>Who designs it?</legend>
      <div class="seg" id="tv-whoseg"><button type="button" data-v="me" aria-pressed="${S.who==='me'}">I design it<small>for me, or as a gift</small></button><button type="button" data-v="card" aria-pressed="${S.who==='card'}">They design it<small>a gift card</small></button></div>
      <div id="tv-gift" class="${S.who==='card'?'':'hide'}" style="display:grid;gap:10px;margin-top:6px">
        <p class="tv-p" style="margin:0">They get a card with a code and choose their own day and place. You choose the poster, size and frame.</p>
        <div class="row"><div><label for="g-til">To</label><input id="g-til" maxlength="30" autocomplete="off" placeholder="e.g. Ella"></div><div><label for="g-fra">From</label><input id="g-fra" maxlength="30" autocomplete="off" placeholder="e.g. Granny"></div></div>
        <div><label for="g-hilsen">A few words <span class="opt">(optional)</span></label><textarea id="g-hilsen" maxlength="160" placeholder="For the night you arrived, and every night since."></textarea></div>
      </div></fieldset>`);
    $('z').closest('fieldset').classList.add('keep');
    wall?.insertAdjacentHTML('beforeend','<div id="gift-prev" aria-label="Preview of the gift card"></div>');
    $('tv-whoseg').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; S.who=b.dataset.v; giftMode(); onChange();});
    // teksten på gavekortet huskes i fanen, så den er der når kunden går tilbake fra betalingen; den legges ikke i lenken (2.1.2027)
    for(const id of ['g-til','g-fra','g-hilsen']){ try{ $(id).value=sessionStorage.getItem('an-'+id)||''; }catch(_){}
      $(id).addEventListener('input',()=>{ try{ sessionStorage.setItem('an-'+id,$(id).value); }catch(_){} giftPrev(); }); }
  }
  function giftPrev(){ if(S.who!=='card'||!$('gift-prev')) return;
    $('gift-prev').innerHTML=giftCard({til:$('g-til').value.trim(),fra:$('g-fra').value.trim(),hilsen:$('g-hilsen').value.trim(),product:pattern,size:S.size,frame:key()==='ingen'?'':ADDONS[key()].name}); }
  function giftMode(){ if(S.redeem||!$('tv-whoseg')) return; const on=S.who==='card';
    for(const x of $('tv-whoseg').children) x.setAttribute('aria-pressed',x.dataset.v===S.who);
    $('tv-gift').classList.toggle('hide',!on); form.classList.toggle('giftmode',on); wall?.classList.toggle('giftmode',on);
    const buy=$('buy'); if(buy) buy.textContent=on?'Buy gift card':'Order';
    giftPrev(); }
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
  const vis=visning();
  $('tv').classList.add('keep');
  function sync(){
    const noFrame=S.size==='70x100'; if(noFrame&&S.kind==='frame') S.kind='none';   // ingen ramme i 70×100
    const fb=$('tv-kind').querySelector('[data-v="frame"]'); fb.disabled=noFrame; fb.title=noFrame?'Frames come in 30×40 and 50×70':''; fb.style.opacity=noFrame?.4:'';
    for(const [id,k] of [['tv-kind','kind'],['tv-fc','frame']]) for(const x of $(id).children) x.setAttribute('aria-pressed',x.dataset.v===S[k]);
    $('tv-frame').classList.toggle('hide',S.kind!=='frame');
    const A=ADDONS[key()];
    fr.classList.remove('a-none','a-frame','a-hanger','wood','dark','pp');
    fr.classList.add('a-'+S.kind); if(A.color) fr.style.setProperty('--fc',A.color);
    if(key()==='eik'||key()==='heng-eik') fr.classList.add('wood');
    vis.update({size:S.size, kind:S.kind, frame:S.frame});
    giftPrev();
  }
  sync(); setTimeout(giftMode,0);
  return {S, key,
    // tar bort bunnteksten før layout() når kunden ikke har valgt «Full text»; a: {place, date, year, motiv, born, until}
    tekst:(svg,a={},alle=false)=>tekst(svg,{...a,niva:S.tekst,alle}),
    decorate:(svg,args,size)=>withCredit(svg,{line:S.line, caption:S.expl?caption(pattern,args):'', tide:pattern==='tidevann', weather:WEATHER.includes(pattern),
                                              align:pattern==='vindblomst'&&args.style==='5'?'end':'middle', size}),
    // tilkjøpets pris i hele enheter (base = plakatens pris), 0 for bare plakat, null når den ikke kan bestilles
    price:(cur,size,base)=>{if(S.size!==size){S.size=size;sync();} return addonPrice(cur,key(),size,base);},
    label:()=>key()==='ingen'?'unframed':ADDONS[key()].name.toLowerCase(),
    note:(cur,size,money,base)=>{if(S.size!==size){S.size=size;sync();} const p=addonPrice(cur,key(),size,base), n=ADDONS[key()].name;
      $('tv-p').textContent=key()==='ingen'?(size==='70x100'?'Fits standard frames. In 70×100 we offer a wooden hanger.':'Fits standard frames.')
        :p==null?`${n}: price to come in this currency.`:key()==='heng-eik'?`${n}: + ${money(cur,p)}. Oak rails top and bottom, with a cord.`:`${n}: ${money(cur,base+p)} for poster and frame, ready to hang.`;},
    payload:()=>({forklaring:S.expl, tekst:S.tekst, tilkjop:key(), linje:S.line.trim(),
      ...(S.redeem?{gave:S.redeem}:{}), ...(S.who==='card'&&!S.redeem?{gavekort:{til:$('g-til').value.trim(),fra:$('g-fra').value.trim(),hilsen:$('g-hilsen').value.trim()}}:{})}),
    gift:()=>S.who==='card'&&!S.redeem,
    query:q=>{if(S.expl) q.set('fx','1'); if(S.tekst!=='dato') q.set('tekst',S.tekst); if(S.line.trim()) q.set('linje',S.line.trim()); if(S.redeem) q.set('gave',S.redeem); else if(S.who==='card') q.set('hvem','kort'); if(key()!=='ingen') q.set('ramme',key());}};
}
