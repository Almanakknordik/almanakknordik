// Shared poster configurator: place (quick picks or any town/address), own place name, coordinates on/off, size,
// live preview, shareable link and ordering. Each product page passes its own fields and drawing function.
// Places: OpenStreetMap (Nominatim) for addresses, Open-Meteo for towns and time zones. Nothing is stored.
export const PLACES=[["Oslo",59.91,10.75,"Europe/Oslo",true],["Stockholm",59.33,18.07,"Europe/Stockholm",true],["København",55.68,12.57,"Europe/Copenhagen",true],["Berlin",52.52,13.4,"Europe/Berlin",true],["Hamburg",53.55,9.99,"Europe/Berlin",true],["München",48.14,11.58,"Europe/Berlin",true],["Bergen",60.39,5.32,"Europe/Oslo",true],["Göteborg",57.71,11.97,"Europe/Stockholm",true],["Helsinki",60.17,24.94,"Europe/Helsinki",true],["Köln",50.94,6.96,"Europe/Berlin",true],["Frankfurt",50.11,8.68,"Europe/Berlin",true],["Trondheim",63.43,10.4,"Europe/Oslo",false],["Stavanger",58.97,5.73,"Europe/Oslo",false],["Kristiansand",58.15,8.0,"Europe/Oslo",false],["Tromsø",69.65,18.96,"Europe/Oslo",false],["Bodø",67.28,14.4,"Europe/Oslo",false],["Ålesund",62.47,6.15,"Europe/Oslo",false],["Drammen",59.74,10.2,"Europe/Oslo",false],["Fredrikstad",59.22,10.93,"Europe/Oslo",false],["Tønsberg",59.27,10.41,"Europe/Oslo",false],["Lillehammer",61.12,10.47,"Europe/Oslo",false],["Hamar",60.79,11.07,"Europe/Oslo",false],["Molde",62.74,7.16,"Europe/Oslo",false],["Arendal",58.46,8.77,"Europe/Oslo",false],["Haugesund",59.41,5.27,"Europe/Oslo",false],["Svolvær",68.23,14.57,"Europe/Oslo",false],["Alta",69.97,23.27,"Europe/Oslo",false],["Kirkenes",69.73,30.05,"Europe/Oslo",false],["Longyearbyen",78.22,15.65,"Arctic/Longyearbyen",false],["Malmö",55.6,13.0,"Europe/Stockholm",false],["Aarhus",56.16,10.2,"Europe/Copenhagen",false],["Reykjavík",64.15,-21.94,"Atlantic/Reykjavik",false],["Tórshavn",62.01,-6.77,"Atlantic/Faroe",false],["Hemsedal",60.86,8.55,"Europe/Oslo",false],["Larkollen",59.32,10.67,"Europe/Oslo",false]];
export const PRICE={'30x40':449,'50x70':649};
const CHECKOUT='https://bestill.almanakknordik.com/checkout';
const $=id=>document.getElementById(id);

const geoCache={};
export async function geocode(q){if(geoCache[q]) return geoCache[q]; let p=null;
  try{const r=await (await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=en&q='+encodeURIComponent(q))).json();
    if(r&&r.length){const a=r[0].address||{}, town=a.city||a.town||a.village||a.hamlet||a.municipality||'';
      const street=a.road?(a.road+(a.house_number?' '+a.house_number:'')):'';
      p={name:street||r[0].name||town||q.split(',')[0].trim(),lat:+(+r[0].lat).toFixed(4),lon:+(+r[0].lon).toFixed(4),found:r[0].display_name};}}catch(_){}
  if(!p){const g=await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name='+encodeURIComponent(q))).json();
    if(!g.results||!g.results.length) throw new Error('nf'); const r=g.results[0];
    p={name:r.name,lat:+r.latitude.toFixed(4),lon:+r.longitude.toFixed(4),found:[r.name,r.admin1,r.country].filter(Boolean).join(', '),tz:r.timezone};}
  if(!p.tz){try{p.tz=(await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=auto&forecast_days=1&daily=sunrise`)).json()).timezone;}catch(_){}}
  if(!p.tz) p.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Oslo';
  return geoCache[q]={...p,query:q};}

// cfg: {product, name (product name for the summary), fields:[input ids], segs:{key:{id, def}}, draw:async ctx=>svg,
//       title:ctx=>string, detail:ctx=>string, payload:ctx=>object, check:ctx=>error string or ''}
export function konfig(cfg){
  const S={place:'Oslo',other:null,coords:true,z:'50x70'};
  for(const [k,v] of Object.entries(cfg.segs||{})) S[k]=v.def;
  const big=PLACES.filter(p=>p[4]),rest=PLACES.filter(p=>!p[4]);
  $('place').innerHTML=`<optgroup label="Big cities">${big.map(p=>`<option>${p[0]}</option>`).join('')}</optgroup><optgroup label="More Nordic places">${rest.map(p=>`<option>${p[0]}</option>`).join('')}</optgroup><option value="*">Another place or address …</option>`;
  const chosen=()=>{if(S.place!=='*'){const p=PLACES.find(p=>p[0]===S.place);return {name:p[0],lat:p[1],lon:p[2],tz:p[3]};} return S.other;};
  const ctx=()=>{const p=chosen(); if(!p) return null; const c={...S,_name:p.name,name:$('pname').value.trim()||p.name,lat:p.lat,lon:p.lon,tz:p.tz,size:S.z};
    for(const id of cfg.fields||[]) c[id]=$(id).value.trim(); return c;};
  let seq=0;
  async function draw(){const c=ctx(); if(!c) return; const my=++seq; $('pname').placeholder=c._name;
    const err=cfg.check?cfg.check(c):''; if(err){$('st').textContent=err; return;}
    let svg; try{svg=await cfg.draw(c);}catch(e){if(my===seq) $('st').textContent=e.message==='data'?'Could not fetch the weather for that night. Try again in a moment.':'Could not draw that. Try another choice.';return;}
    if(my!==seq) return;
    $('poster').innerHTML=svg; $('frame').classList.toggle('small',S.z==='30x40');
    if(/^Could not|^Choose/.test($('st').textContent)) $('st').textContent='';
    $('sum-t').textContent=cfg.title(c); $('sum-d').textContent=`${cfg.name} · ${cfg.detail(c)} · ${S.z.replace('x','×')} cm · unframed`; $('sum-p').textContent='NOK '+PRICE[S.z];
    try{const q=new URLSearchParams({place:S.place==='*'?(S.other?S.other.query:''):S.place,z:S.z});
      for(const k of Object.keys(cfg.segs||{})) q.set(k,S[k]);
      for(const id of cfg.fields||[]) if($(id).value.trim()) q.set(id,$(id).value.trim());
      if($('pname').value.trim()) q.set('name',$('pname').value.trim()); if(!S.coords) q.set('nc','1');
      history.replaceState(null,'','?'+q+'#make');}catch(_){}
  }
  async function findOther(){const q=$('other').value.trim(),st=$('st'); if(!q) return; st.textContent='Looking up the place …';
    try{S.other=await geocode(q); st.textContent=`Found: ${S.other.found}.`; draw();}
    catch(e){st.textContent=e.message==='nf'?'Place not found. Try another name or address.':'Could not look up the place just now.';}}
  const segs={...(cfg.segs||{}),z:{id:'z'}};
  for(const [k,v] of Object.entries(segs)) $(v.id).addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; S[k]=b.dataset.v;
    for(const x of $(v.id).children) x.setAttribute('aria-pressed',x===b); draw();});
  const press=()=>{for(const [k,v] of Object.entries(segs)) for(const x of $(v.id).children) x.setAttribute('aria-pressed',x.dataset.v===S[k]);};
  let tm; const later=(fn,ms)=>{clearTimeout(tm);tm=setTimeout(fn,ms);};
  $('place').addEventListener('change',()=>{S.place=$('place').value; $('other-box').classList.toggle('hide',S.place!=='*'); $('st').textContent='';
    if(S.place==='*'){$('other').focus(); if($('other').value.trim()) findOther();} else draw();});
  $('other').addEventListener('input',()=>later(findOther,1100));
  $('other').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(tm);findOther();}});
  $('pname').addEventListener('input',()=>later(draw,150));
  for(const id of cfg.fields||[]){$(id).addEventListener('change',draw); if($(id).tagName==='INPUT'&&$(id).type==='text') $(id).addEventListener('input',()=>later(draw,300));}
  $('coords').addEventListener('change',()=>{S.coords=$('coords').checked;draw();});
  $('f').addEventListener('submit',async e=>{e.preventDefault(); const c=ctx(),st=$('o-st');
    if(!c){st.textContent='Choose a place first.';return;} const err=cfg.check?cfg.check(c):''; if(err){st.textContent=err;return;}
    const order={product:`${cfg.product}-${S.z}`,place:c.name,lat:c.lat,lon:c.lon,tz:c.tz,coords:S.coords,...cfg.payload(c)};
    st.textContent='Opening checkout …';
    try{const r=await fetch(CHECKOUT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order)});const j=await r.json(); if(j.url){location.href=j.url;return;} throw 0;}
    catch(_){const body=`Hello,\n\nI would like to order this ${cfg.name} poster:\n\n${$('sum-t').textContent}\n${$('sum-d').textContent}\nLink: ${location.href}\n\nName:\nShipping address:\n\nBest regards\n`;
      st.innerHTML=`Online checkout opens soon. <a href="mailto:hei@almanakknordik.com?subject=${encodeURIComponent(`Order: ${cfg.name} · `+$('sum-t').textContent)}&body=${encodeURIComponent(body)}">Send the order by e-mail instead →</a> It is written for you.`;}});
  // start from the link
  const Q=new URLSearchParams(location.search);
  if(PRICE[Q.get('z')]) S.z=Q.get('z');
  for(const [k,v] of Object.entries(cfg.segs||{})) if([...$(v.id).children].some(x=>x.dataset.v===Q.get(k))) S[k]=Q.get(k);
  for(const id of cfg.fields||[]) if(Q.get(id)) $(id).value=Q.get(id);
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
