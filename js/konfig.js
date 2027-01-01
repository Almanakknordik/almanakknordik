// Shared poster configurator: place (quick picks or any town/address), own place name, coordinates on/off, size,
// live preview, shareable link and ordering. Each product page passes its own fields and drawing function.
// Places: OpenStreetMap (Nominatim) for addresses, Open-Meteo for towns and time zones. Nothing is stored.
export const PLACES=[["Oslo",59.91,10.75,"Europe/Oslo",true],["Stockholm",59.33,18.07,"Europe/Stockholm",true],["Copenhagen",55.68,12.57,"Europe/Copenhagen",true],["Berlin",52.52,13.4,"Europe/Berlin",true],["Hamburg",53.55,9.99,"Europe/Berlin",true],["Munich",48.14,11.58,"Europe/Berlin",true],["Bergen",60.39,5.32,"Europe/Oslo",true],["Gothenburg",57.71,11.97,"Europe/Stockholm",true],["Helsinki",60.17,24.94,"Europe/Helsinki",true],["Cologne",50.94,6.96,"Europe/Berlin",true],["Frankfurt",50.11,8.68,"Europe/Berlin",true],["Trondheim",63.43,10.4,"Europe/Oslo",false],["Stavanger",58.97,5.73,"Europe/Oslo",false],["Kristiansand",58.15,8.0,"Europe/Oslo",false],["Tromsø",69.65,18.96,"Europe/Oslo",false],["Bodø",67.28,14.4,"Europe/Oslo",false],["Ålesund",62.47,6.15,"Europe/Oslo",false],["Drammen",59.74,10.2,"Europe/Oslo",false],["Fredrikstad",59.22,10.93,"Europe/Oslo",false],["Tønsberg",59.27,10.41,"Europe/Oslo",false],["Lillehammer",61.12,10.47,"Europe/Oslo",false],["Hamar",60.79,11.07,"Europe/Oslo",false],["Molde",62.74,7.16,"Europe/Oslo",false],["Arendal",58.46,8.77,"Europe/Oslo",false],["Haugesund",59.41,5.27,"Europe/Oslo",false],["Svolvær",68.23,14.57,"Europe/Oslo",false],["Alta",69.97,23.27,"Europe/Oslo",false],["Kirkenes",69.73,30.05,"Europe/Oslo",false],["Longyearbyen",78.22,15.65,"Arctic/Longyearbyen",false],["Malmö",55.6,13.0,"Europe/Stockholm",false],["Aarhus",56.16,10.2,"Europe/Copenhagen",false],["Reykjavík",64.15,-21.94,"Atlantic/Reykjavik",false],["Tórshavn",62.01,-6.77,"Atlantic/Faroe",false],["Hemsedal",60.86,8.55,"Europe/Oslo",false],["Larkollen",59.32,10.67,"Europe/Oslo",false]];
// Same table as PRICES in worker/src/index.js (whole units). s = 30×40, m = 50×70 Regn og sol / Solens buer, l = 50×70 personal, xl = 70×100.
export const PRICES={nok:{s:449,m:549,l:649,xl:749},sek:{s:449,m:549,l:649,xl:749},dkk:{s:299,m:369,l:429,xl:499},eur:{s:39,m:49,l:59,xl:65}};
export const PRICE={'30x40':449,'50x70':649,'70x100':749};   // NOK, kept for older pages
const CUR_LABEL={nok:'NOK',sek:'SEK',dkk:'DKK',eur:'€'};
export const money=(cur,v)=>cur==='eur'?`€${v}`:`${CUR_LABEL[cur]} ${v}`;
const EURO=['FI','DE','NL','AT','BE','FR','IE','IT','ES','PT','LU','EE','LV','LT'];
export const curFromLang=()=>{const l=(navigator.languages||[navigator.language||'']).join(',');
  return /\bsv\b|-SE\b/.test(l)?'sek':/\bda\b|-DK\b/.test(l)?'dkk':/\b(nb|nn|no)\b|-NO\b/.test(l)?'nok':new RegExp(`-(${EURO.join('|')})\\b`).test(l)?'eur':'nok';};
const CHECKOUT='https://almanakk-ditt-aar.kaareclaesson.workers.dev/checkout';
export const PRIS='https://almanakk-ditt-aar.kaareclaesson.workers.dev/pris';
const $=id=>document.getElementById(id);
import { tilvalg } from './tilvalg.js';
import { layout } from './layout.js';   // Layout-steget (5.12.2026), se form.js
import { search } from './vaer.js';   // place search via OpenStreetMap, no Open-Meteo   // forklaringslinje og ramme/oppheng (30.11.2026)

import { senere, lagreNaa, drar } from './flyt.js';   // 31.12.2026
const geoCache={};
export async function geocode(q){if(geoCache[q]) return geoCache[q];
  return geoCache[q]={...await search(q),query:q};}

// cfg: {product, name (product name for the summary), fields:[input ids], segs:{key:{id, def}}, draw:async ctx=>svg,
//       title:ctx=>string, detail:ctx=>string, payload:ctx=>object, check:ctx=>error string or ''}
export function konfig(cfg){
  const S={place:'Oslo',other:null,coords:true,z:'50x70',cur:'nok'};
  const tier=z=>z==='30x40'?'s':z==='70x100'?'xl':(cfg.tier50||'l');
  const price=(z=S.z)=>money(S.cur,PRICES[S.cur][tier(z)]);
  // Currency: the visitor's country (asked from the payment worker), with a menu to change it.
  if(!$('cur')) $('z').insertAdjacentHTML('afterend','<div class="cur"><label for="cur">Currency</label><select id="cur"><option value="nok">NOK</option><option value="sek">SEK</option><option value="dkk">DKK</option><option value="eur">EUR</option></select></div>');
  const base=()=>PRICES[S.cur][tier(S.z)], total=()=>{const ap=tv.price(S.cur,S.z,base()); return ap==null?`${price()} + ${tv.label()}`:money(S.cur,base()+ap);};
  const labels=()=>{for(const b of $('z').children){const sm=b.querySelector('small'); if(sm) sm.textContent=price(b.dataset.v);} $('cur').value=S.cur; $('sum-p').textContent=total(); tv.note(S.cur,S.z,money,base());};
  const tv=tilvalg({pattern:cfg.product, onChange:()=>{labels();draw();}});
  for(const [k,v] of Object.entries(cfg.segs||{})) S[k]=v.def;
  const big=PLACES.filter(p=>p[4]),rest=PLACES.filter(p=>!p[4]);
  $('place').innerHTML=`<optgroup label="Big cities">${big.map(p=>`<option>${p[0]}</option>`).join('')}</optgroup><optgroup label="More Nordic places">${rest.map(p=>`<option>${p[0]}</option>`).join('')}</optgroup><option value="*">Another place or address …</option>`;
  const chosen=()=>{if(S.place!=='*'){const p=PLACES.find(p=>p[0]===S.place);return {name:p[0],lat:p[1],lon:p[2],tz:p[3]};} return S.other;};
  const ctx=()=>{const p=chosen(); if(!p) return null; const c={...S,_name:p.name,name:$('pname').value.trim()||p.name,lat:p.lat,lon:p.lon,tz:p.tz,size:S.z,rask:drar()};
    for(const id of cfg.fields||[]) c[id]=$(id).value.trim(); return c;};
  // Lenken (adressefeltet) lagres også når tegningen feiler, så størrelse, ramme og egen linje ikke går tapt (2.12.2026)
  const saveLink=()=>senere(skrivLenke);
  function skrivLenke(){
    try{const q=new URLSearchParams({place:S.place==='*'?(S.other?S.other.query:''):S.place,z:S.z,valuta:S.cur});
      for(const k of Object.keys(cfg.segs||{})) q.set(k,S[k]);
      for(const id of cfg.fields||[]) if($(id).value.trim()) q.set(id,$(id).value.trim());
      if($('pname').value.trim()) q.set('name',$('pname').value.trim()); if(!S.coords) q.set('nc','1'); tv.query(q);
      history.replaceState(null,'','?'+q+'#make');}catch(_){}
  }
  // En lenke med ugyldig dato eller sted skal ikke gi tom plakat: vis eksempeldagen i Oslo, meldingen forteller hva som må endres.
  const EXAMPLE=()=>cfg.product==='tidevann'?'2027-06-21':'2025-06-21';
  async function example(c){ try{ const p=PLACES[0], f={...c,_name:p[0],name:c.name===c._name?p[0]:c.name,lat:p[1],lon:p[2],tz:p[3]};
      if('date' in f) f.date=EXAMPLE(); if(cfg.check&&cfg.check(f)) return;
      $('poster').innerHTML=tv.decorate(layout(tv.tekst(await cfg.draw(f),{place:f.name,date:f.date,year:f.year,motiv:f.motiv,born:f.born,until:f.until}),{oppsett:f.lay,marg:f.marg}),{place:f.name,year:+f.year||null,date:f.date,version:f.version,style:f.style,...(cfg.capArgs?cfg.capArgs(f):{})},S.z);
    }catch(_){} }
  let seq=0, feil='';   // feil: siste melding fra tegningen, tas bort når en plakat er tegnet igjen
  async function draw(){const c=ctx(); if(!c) return; const my=++seq; $('pname').placeholder=c._name;
    const sum=()=>{$('sum-t').textContent=cfg.title(c); $('sum-d').textContent=`${cfg.name} · ${cfg.detail(c)} · ${S.z.replace('x','×')} cm · ${tv.label()}`; $('sum-p').textContent=total();};
    const err=cfg.check?cfg.check(c):''; if(err){$('st').textContent=err; saveLink(); if(!$('poster').querySelector('svg')) await example(c); return;}
    let svg; try{svg=await cfg.draw(c);}catch(e){if(my===seq) $('st').textContent=e.message==='nodata'?(cfg.noData||'There is no preview for that yet. Try a place from the list.'):e.message==='data'?'Could not fetch the weather just now. Try again in a moment.':'Could not draw that. Try another choice.'; if(my===seq){ feil=$('st').textContent; sum(); saveLink(); if(!$('poster').querySelector('svg')) await example(c); } return;}
    if(my!==seq) return;
    svg=layout(tv.tekst(svg,{place:c.name,date:c.date,year:c.year,motiv:c.motiv,born:c.born,until:c.until}),{oppsett:c.lay,marg:c.marg});
    svg=tv.decorate(svg,{place:c.name,year:+c.year||null,date:c.date,version:c.version,style:c.style,...(cfg.capArgs?cfg.capArgs(c):{})},S.z);
    $('poster').innerHTML=svg; $('frame').classList.toggle('small',S.z==='30x40');
    document.dispatchEvent(new CustomEvent('an:place',{detail:{name:c._name,lat:c.lat,lon:c.lon,tz:c.tz}}));   // «Look up»-kortet (ux.js)
    if(/^Could not|^Choose/.test($('st').textContent)||(feil&&$('st').textContent===feil)) $('st').textContent=''; feil='';
    sum(); saveLink();
  }
  async function findOther(){const q=$('other').value.trim(),st=$('st'); if(!q) return; st.textContent='Looking up the place …';
    try{S.other=await geocode(q); st.textContent=`Found: ${S.other.found}.`; draw();}
    catch(e){st.textContent=e.message==='nf'?'Place not found. Try another name or address.':'Could not look up the place just now.';}}
  const segs={...(cfg.segs||{}),z:{id:'z'}};
  for(const [k,v] of Object.entries(segs)) $(v.id).addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; S[k]=b.dataset.v;
    for(const x of $(v.id).children) x.setAttribute('aria-pressed',x===b); labels(); draw();});
  const press=()=>{for(const [k,v] of Object.entries(segs)) for(const x of $(v.id).children) x.setAttribute('aria-pressed',x.dataset.v===S[k]);};
  let tm; const later=(fn,ms)=>{clearTimeout(tm);tm=setTimeout(fn,ms);};
  $('place').addEventListener('change',()=>{S.place=$('place').value; $('other-box').classList.toggle('hide',S.place!=='*'); $('st').textContent='';
    if(S.place==='*'){$('other').focus(); if($('other').value.trim()) findOther();} else draw();});
  $('other').addEventListener('input',()=>later(findOther,1100));
  $('other').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(tm);findOther();}});
  $('pname').addEventListener('input',()=>later(draw,150));
  for(const id of cfg.fields||[]){$(id).addEventListener('change',draw); if($(id).tagName==='INPUT'&&$(id).type==='text') $(id).addEventListener('input',()=>later(draw,300));}
  $('coords').addEventListener('change',()=>{S.coords=$('coords').checked;draw();});
  $('f').addEventListener('submit',async e=>{e.preventDefault(); lagreNaa(); const c=ctx(),st=$('o-st');
    if(!c){st.textContent='Choose a place first.';return;} const err=cfg.check?cfg.check(c):''; if(err){st.textContent=err;return;}
    const order={retur:location.pathname+location.search,product:`${cfg.product}-${S.z}`,currency:S.cur,place:c.name,lat:c.lat,lon:c.lon,tz:c.tz,coords:S.coords,...cfg.payload(c),...((cfg.fields||[]).includes('lay')?{lay:c.lay,marg:+c.marg}:{}),...tv.payload()};
    st.textContent='Opening checkout …';
    try{const r=await fetch(CHECKOUT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order)});const j=await r.json(); if(j.url){location.href=j.url;return;} if(r.status===400&&j.error){st.textContent=j.error.replace(/\.?$/,'.');return;} throw 0;}
    catch(_){const body=`Hello,\n\nI would like to order this ${cfg.name} poster:\n\n${$('sum-t').textContent}\n${$('sum-d').textContent}\nLink: ${location.href}\n\nName:\nShipping address:\n\nBest regards\n`;
      st.innerHTML=`Something went wrong when opening the payment page. Please try again in a moment, or write to <a href="mailto:hei@almanakknordik.com">hei@almanakknordik.com</a>. Your design is kept in this page’s link.`;}});
  // start from the link
  const Q=new URLSearchParams(location.search);
  if(['30x40','50x70','70x100'].includes(Q.get('z'))) S.z=Q.get('z');
  const qc=Q.get('valuta'); S.cur=PRICES[qc]?qc:curFromLang();
  if(!PRICES[qc]) fetch(PRIS).then(r=>r.json()).then(j=>{if(PRICES[j.currency]&&!curTouched){S.cur=j.currency;labels();draw();}}).catch(()=>{});
  let curTouched=false; $('cur').addEventListener('change',()=>{curTouched=true;S.cur=$('cur').value;labels();draw();});
  labels();
  for(const [k,v] of Object.entries(cfg.segs||{})) if([...$(v.id).children].some(x=>x.dataset.v===Q.get(k))) S[k]=Q.get(k);
  for(const id of cfg.fields||[]) if(Q.get(id)) $(id).value=Q.get(id);
  // An example day, so the preview is never empty when the page opens (midsummer; tides use the 2027 tables).
  if($('date')&&!$('date').value) $('date').value=EXAMPLE();
  if(Q.get('name')) $('pname').value=Q.get('name').slice(0,40);
  if(Q.get('nc')==='1'){S.coords=false;$('coords').checked=false;}
  press();
  const pl=Q.get('place');
  if(pl&&PLACES.some(p=>p[0]===pl)){S.place=pl;$('place').value=pl;draw();}
  else if(pl){S.place='*';$('place').value='*';$('other').value=pl;$('other-box').classList.remove('hide');findOther();}
  else{$('place').value=S.place;draw();}
  document.fonts&&document.fonts.ready.then(draw);
  return {draw,S};
}
