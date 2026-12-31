// Forhåndsvisning som ser ekte ut (2.12.2026), felles for alle konfiguratorene via tilvalg.js.
//  · Alt måles i centimeter: papiret har riktig format per størrelse, rammen er 2 cm bred og dekker 0,5 cm av papirkanten
//    (falsen), opphenget har lister på 1,8 cm som klemmer 1 cm av papiret. Skygger og kanter følger samme mål.
//  · «Close up»: plakaten stor, på en lys vegg (utsnitt av rombildet), med papirstruktur, skygge og glass.
//  · «In a room»: plakaten i riktig skala over en kommode på ca. 107 cm (Pexels 20553171, Pexels-lisensen; den tomme rammen er malt bort).
// Bruk: const v=visning(); v.update({size:'50x70', kind:'none'|'frame'|'hanger', frame:'eik'|'hvit'|'svart'})
const PAPER={'30x40':[30,40],'50x70':[50,70],'70x100':[70,100]};
const FACE=2.0, LIP=0.5, RAIL=1.8, CLAMP=1.0, OVER=1.2;           // cm
// Rombildet: 1200×1562 px, utsnitt av originalen. Plakatens midtlinje, underkant og skala (andel av bildebredden).
const ROOM={src:'rom-kommode.jpg', ratio:1200/1562, cx:0.5096, bottom:0.5811, perCm:13.8/2812};
const NOISE=`url("${new URL('../img/papirkorn.png',import.meta.url).href}")`;   // papirkornet som ferdig bilde: som SVG-filter måtte mobilen regne det på nytt hver gang plakaten ble tegnet (31.12.2026)
const FRAMES={   // lys ovenfra og fra venstre: topp lysest, bunn mørkest; hjørnene blir gjæret av seg selv
  eik:  ['#dcc39f','#d0b389','#bf9c70','#b38f64'],
  hvit: ['#f8f7f3','#eeede8','#e1dfd8','#d6d3cb'],
  svart:['#3b3a37','#2f2e2c','#232220','#1b1a19']};
const CSS=`
.wall{--cm:6px;overflow:hidden;background:#d9d7d2 var(--room-bg) 46% 22%/320% auto no-repeat!important}
.wall .stage{position:relative;isolation:isolate;width:100%;display:flex;justify-content:center;align-items:center}
.wall .frame{position:relative;box-sizing:content-box;background:none!important;box-shadow:none!important;margin:0!important;transition:none!important}
.wall .frame .sheet{position:relative;overflow:hidden;width:calc(var(--pw)*var(--cm));height:calc(var(--ph)*var(--cm));background:#f4f1ea}
.wall .frame .sheet #poster, .wall .frame .sheet #poster>svg{display:block;width:100%!important;height:100%!important;padding:0!important;margin:0!important;background:none!important;box-shadow:none!important}
.wall .frame .sheet::after{content:'';position:absolute;inset:0;pointer-events:none;background:${NOISE},linear-gradient(165deg,#ffffff14,#0000 45%,#00000010);mix-blend-mode:multiply;opacity:.4}
/* skygge mot veggen: lyset kommer ovenfra til venstre, som i rombildet */
.wall .frame::before{content:'';position:absolute;inset:0;pointer-events:none;z-index:-1;
  box-shadow:calc(var(--cm)*.12) calc(var(--cm)*.2) calc(var(--cm)*.35) #0000002e, calc(var(--cm)*.6) calc(var(--cm)*1.3) calc(var(--cm)*2.2) calc(var(--cm)*-.4) #00000038}
.wall .frame.a-none::before{box-shadow:calc(var(--cm)*.08) calc(var(--cm)*.12) calc(var(--cm)*.2) #00000024, calc(var(--cm)*.25) calc(var(--cm)*.5) calc(var(--cm)*1) calc(var(--cm)*-.2) #00000022}
.wall .frame.a-none{padding:0!important}
.wall .frame.a-frame{padding:calc((${FACE} - ${LIP})*var(--cm))!important}
.wall .frame.a-frame::after{content:'';position:absolute;inset:0;pointer-events:none;border:calc(${FACE}*var(--cm)) solid;border-color:var(--f0) var(--f2) var(--f3) var(--f1);
  box-shadow:inset calc(var(--cm)*.1) calc(var(--cm)*.18) calc(var(--cm)*.3) #00000045, 0 0 0 .5px #0000002a;
  background:linear-gradient(118deg,#fff0 30%,#ffffff0a 48%,#fff0 66%)}
.wall .frame.a-hanger{padding:calc((${RAIL} - ${CLAMP})*var(--cm)) 0!important}
.wall .frame.a-hanger .bar{display:block!important;position:absolute;left:calc(-${OVER}*var(--cm))!important;right:calc(-${OVER}*var(--cm))!important;height:calc(${RAIL}*var(--cm))!important;border-radius:calc(var(--cm)*.15);
  background:linear-gradient(180deg,#e0c8a4,#cfb185 45%,#b8956a)!important;box-shadow:calc(var(--cm)*.1) calc(var(--cm)*.3) calc(var(--cm)*.5) #0000004d!important;z-index:2}
.wall .frame.a-hanger.dark .bar{background:linear-gradient(180deg,#76604e,#56412f 50%,#3f2f22)!important}
.wall .frame.a-hanger .bar.t{top:0!important} .wall .frame.a-hanger .bar.b{bottom:0!important;top:auto!important}
.wall .frame.a-hanger .cord{display:block!important;position:absolute;left:30%;width:40%;top:calc(var(--cm)*-8)!important;height:calc(var(--cm)*8)!important}
.wall .frame.a-hanger .sheet{background:#f4f1ea}
.wall .frame.a-hanger .sheet::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(90deg,#0000000d,#0000 12%,#0000 88%,#0000000d)}
.wall .frame .bar,.wall .frame .cord{display:none}
.wall.vis-room{padding:0!important;background:#d2d0cb!important;align-items:center}
.wall.vis-room .stage{background:var(--room-bg) center/100% 100% no-repeat;aspect-ratio:${ROOM.ratio};display:block;width:auto;max-width:100%}
.wall.vis-room .frame{position:absolute!important;filter:brightness(.95) saturate(.96)}
.wall .vis-tog{position:absolute;right:8px;top:8px;z-index:5;display:flex;background:#ffffffd9;font:12px 'Inter',system-ui,sans-serif}
.wall .vis-tog button{border:0;background:none;padding:7px 10px;min-height:0;color:#33332f;cursor:pointer;font:inherit;letter-spacing:.02em}
.wall .vis-tog button[aria-pressed=true]{background:#33332f;color:#fff}
.wall .vis-note{position:absolute;left:10px;bottom:8px;z-index:5;font:11px 'Inter',system-ui,sans-serif;color:#33332fcc;background:#ffffffb3;padding:3px 7px;display:none}
.wall.vis-room .vis-note{display:block}
.wall.giftmode .stage,.wall.giftmode .vis-tog,.wall.giftmode .vis-note{display:none!important}
`;
export function visning(){
  const wall=document.querySelector('.wall'), fr=document.getElementById('frame'), poster=document.getElementById('poster');
  if(!wall||!fr||!poster) return {update(){}};
  const base=new URL('../img/',import.meta.url).href;
  document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
  wall.style.setProperty('--room-bg',`url("${base}${ROOM.src}")`);
  wall.style.position=getComputedStyle(wall).position==='static'?'relative':getComputedStyle(wall).position;
  // papiret får sin egen flate (struktur, fals), og rammen står på en scene som kan bli et rom
  const sheet=document.createElement('div'); sheet.className='sheet'; poster.replaceWith(sheet); sheet.append(poster);
  const stage=document.createElement('div'); stage.className='stage'; fr.replaceWith(stage); stage.append(fr);
  let mode='close'; try{ if(localStorage.getItem('an-vis')==='room') mode='room'; }catch(_){}
  wall.insertAdjacentHTML('beforeend',`<div class="vis-tog" role="group" aria-label="Preview"><button type="button" data-m="close">Close up</button><button type="button" data-m="room">In a room</button></div><p class="vis-note">To scale, over a 107 cm sideboard</p>`);
  const tog=wall.querySelector('.vis-tog');
  tog.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; mode=b.dataset.m; try{localStorage.setItem('an-vis',mode);}catch(_){} layout();});
  let cur={size:'50x70',kind:'none',frame:'eik'};
  // Papirformatet tas fra tegningen som faktisk vises (viewBox), ikke bare fra valget: mens en ny tegning lages,
  // eller når datoen er ugyldig og den gamle står, får papiret aldri et annet format enn bildet på det.
  const shown=()=>{const svg=poster.tagName.toLowerCase()==='svg'?poster:poster.querySelector('svg'), vb=svg&&svg.viewBox&&svg.viewBox.baseVal;
    if(!vb||!vb.width||!vb.height) return cur.size; const a=vb.width/vb.height;
    return Math.abs(a-.75)<.01?'30x40':Math.abs(a-.7)<.006?'70x100':Math.abs(a-5/7)<.006?'50x70':cur.size;};
  function outer(){ const [w,h]=PAPER[shown()]||PAPER['50x70'];
    if(cur.kind==='frame') return {w:w+2*(FACE-LIP), h:h+2*(FACE-LIP), top:0};
    if(cur.kind==='hanger') return {w:w+2*OVER, h:h+2*(RAIL-CLAMP), top:8};   // snoren over
    return {w, h, top:0}; }
  function layout(){
    for(const x of tog.children) x.setAttribute('aria-pressed',x.dataset.m===mode);
    wall.classList.toggle('vis-room',mode==='room');
    const size=shown(), [pw,ph]=PAPER[size]||PAPER['50x70'], o=outer();
    fr.style.setProperty('--pw',pw); fr.style.setProperty('--ph',ph);
    const F=FRAMES[cur.frame]||FRAMES.eik; F.forEach((c,i)=>fr.style.setProperty('--f'+i,c));
    fr.style.setProperty('width','auto','important');
    const cs=getComputedStyle(wall), padX=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight), padY=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
    const W=wall.clientWidth-padX, Hmax=(matchMedia('(max-width:760px)').matches?wall.clientHeight-padY:Math.min(innerHeight*.78,900))||600;
    let cm;
    if(mode==='room'){
      // På smal skjerm fyller rommet hele flaten og zoomes inn rundt plakaten (kommoden er fortsatt med som målestokk),
      // ellers blir 30×40 et frimerke. På PC vises hele bildet.
      const narrow=W<520, sw=narrow?W:Math.min(W, Hmax*ROOM.ratio), sh=narrow?Hmax:sw/ROOM.ratio; stage.style.width=sw+'px'; stage.style.height=sh+'px';
      const bw=narrow?Math.max(sw, sh*ROOM.ratio):sw, per=bw*ROOM.perCm, Z=narrow?Math.max(1,Math.min(1.9,.56*sh/((o.h+o.top)*per))):1;
      const pw2=bw*Z, ph2=pw2/ROOM.ratio, clamp=(v,lo)=>Math.min(0,Math.max(lo,v));
      const ox=clamp(sw/2-pw2*ROOM.cx, sw-pw2), oy=clamp(.64*sh-ph2*ROOM.bottom, sh-ph2);
      stage.style.backgroundSize=`${pw2}px ${ph2}px`; stage.style.backgroundPosition=`${ox}px ${oy}px`;
      cm=pw2*ROOM.perCm;
      fr.style.left=(ox+pw2*ROOM.cx-o.w*cm/2+(cur.kind==='hanger'?OVER*cm:0))+'px';
      fr.style.top=(oy+ph2*ROOM.bottom-o.h*cm)+'px';
    } else {
      stage.style.width=''; stage.style.height=''; stage.style.backgroundSize=''; stage.style.backgroundPosition='';
      fr.style.left=''; fr.style.top='';
      // nærbilde: så stort som plassen gir, men 30×40 litt mindre enn de store, så størrelsene føles forskjellige
      const maxW=Math.min(W*.86, size==='30x40'?380:size==='50x70'?440:470);
      cm=Math.min(maxW/o.w, Hmax*.9/(o.h+o.top));
    }
    wall.style.setProperty('--cm',cm.toFixed(3)+'px');
    if(mode!=='room') stage.style.minHeight=((o.h+o.top)*cm)+'px';
    else stage.style.minHeight='';
    stage.style.paddingTop=mode==='room'?'':(o.top*cm)+'px';
  }
  new ResizeObserver(()=>layout()).observe(wall);
  // Ny tegning i samme format endrer ikke målene: da slipper nettleseren å måle siden på nytt for hvert bilde mens man drar (31.12.2026)
  let format=''; new MutationObserver(()=>{const s=shown(); if(s!==format){format=s; layout();}}).observe(poster,{childList:true,attributes:true,attributeFilter:['viewBox']});
  addEventListener('resize',layout);
  return {update(next){ cur={...cur,...next}; layout(); }};
}
