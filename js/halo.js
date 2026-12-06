// «Your Halo» (6.12.2026): halosystemet slik iskrystaller ville tegnet det rundt solen (eller månen) på din dag, ditt sted, ditt klokkeslett.
// Geometrien er regnet ut: brytning i sekskantede iskrystaller (n_is = 1,3020 + 3100/λ²), plassert etter ekte sol-/månehøyde.
// 22°- og 46°-ringen, sidesolene (forsvinner over 58°), den sirkumzenitale buen (bare under 32°), horisontsirkelen, 120°-sidesolene, solsøylen (lav sol).
// Bildet er sentrert på solen (asimutal ekvidistant), så hver ring blir en hel sirkel. Zoom (f1) velger hvor mye av himmelen som vises.
// Ren vektor-SVG (radialgradient, ellipser, linjer, feGaussianBlur), som resvg i ordre-workeren også tegner. Samme fil i js/ og worker/src/.
// Ærlig: plakaten viser hva iskrystaller ville tegnet, ikke at det faktisk var halo den dagen.
import { coord, footer, paperBox, dateIn, lang, esc } from './brand.js';
import { fullMoons } from './fullmaaner.js';
import { moonAltAz } from './moon.js';
import { tzOffsetMin } from './dagen.js';
import { formVal } from './formspec.js';

export const UTTRYKK_NAVN={papir:'Ink on paper',natt:'Light on night'};
export const FARGE_NAVN={spekter:'Halo colours',fjord:'Fjord colours',entone:'One tone'};
export const U={papir:{bg:'#ebe5d6',ink:'#33332f',mono:[51,51,47]},natt:{bg:'#0b0d14',ink:'#cdc6ba',mono:[214,208,196]}};
const D2R=Math.PI/180, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), f1=v=>+v.toFixed(1), f2=v=>+v.toFixed(2), f3=v=>+v.toFixed(3);
const LAMS=[430,455,480,505,530,555,580,605,630,655,680];
const nIce=l=>1.3020+3100/(l*l);
const deg=x=>x/D2R, asin=x=>Math.asin(clamp(x,-1,1)), acos=x=>Math.acos(clamp(x,-1,1));
// Lysstyrke per bølgelengde (øyets følsomhet), normalisert
const W=(()=>{const w=LAMS.map(l=>Math.exp(-(((l-560)/95)**2))); const s=w.reduce((a,b)=>a+b,0); return w.map(v=>v/s*2.6);})();
function lerpTab(tab,x){ if(x<=tab[0][0]) return tab[0][1]; for(let i=1;i<tab.length;i++) if(x<=tab[i][0]){const [a,ca]=tab[i-1],[b,cb]=tab[i],f=(x-a)/(b-a); return ca.map((v,k)=>v+(cb[k]-v)*f);} return tab[tab.length-1][1]; }
// Rolige farger: haloens egne farger (dempet), Fjord-paletten etter bølgelengde, eller én tone
const SPEKTER=[[430,[118,112,168]],[470,[108,140,182]],[510,[128,163,142]],[560,[204,188,122]],[600,[208,150,96]],[640,[192,108,86]],[680,[168,92,80]]];
const FJ=[[420,[70,95,125]],[500,[105,135,128]],[570,[185,165,128]],[650,[196,138,118]]];
function lamCols(farge,u,kilde){
  return LAMS.map(l=>{ let c=farge==='entone'?u.mono:lerpTab(farge==='fjord'?FJ:SPEKTER,l);
    if(kilde==='maane'&&farge!=='entone') c=c.map((v,k)=>v*.55+u.mono[k]*.45);   // månehalo: blekere farger
    if(u===U.natt&&farge!=='entone') c=c.map(v=>Math.min(255,v*1.18+18));
    return c; });
}
const rgb=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,255))).join(',')})`;

// Halo-vinkler per bølgelengde (grader)
function vinkler(se){
  const ce=Math.cos(se*D2R), sn=Math.sin(se*D2R);
  return LAMS.map(l=>{ const n=nIce(l), npr=Math.sqrt(Math.max(n*n-sn*sn,0))/ce;
    return {d22:2*deg(asin(n*.5))-60, d46:2*deg(asin(n*Math.SQRT1_2))-90, dp:npr*.5<1?2*deg(asin(npr*.5))-60:null, zc:deg(acos(Math.sqrt(Math.max(n*n-ce*ce,0))))}; });
}
// Sentrert på solen: retning (høyde, asimut) -> punkt på arket. Samme projeksjon som skissene (proj_sun).
function projektor(se,saz,cx,cy,k){
  const e=se*D2R, a=saz*D2R, s=[Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)], r=[Math.cos(a),0,-Math.sin(a)];
  const u=[s[1]*r[2]-s[2]*r[1], s[2]*r[0]-s[0]*r[2], s[0]*r[1]-s[1]*r[0]], dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
  return (el,az)=>{ const E=el*D2R, A=az*D2R, d=[Math.cos(E)*Math.sin(A),Math.sin(E),Math.cos(E)*Math.cos(A)];
    const rho=deg(acos(dot(d,s))), th=Math.atan2(dot(d,r),dot(d,u)); return [cx+rho*Math.sin(th)*k, cy-rho*Math.cos(th)*k, rho]; };
}
// Solens høyde og asimut (Almanac-formlene, ~0,01°), med lysbrytning (Bennett). Asimut fra nord mot øst.
export function solAltAz(ms,lat,lon){
  const n=ms/864e5+2440587.5-2451545, L=280.460+0.9856474*n, g=(357.528+0.9856003*n)*D2R;
  const lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*D2R, eps=(23.439-0.0000004*n)*D2R;
  const ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)), dec=Math.asin(Math.sin(eps)*Math.sin(lam));
  const H=((280.46061837+360.98564736629*n+lon)*D2R-ra), phi=lat*D2R;
  const alt=deg(Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H)));
  const az=(deg(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi)))+180+360)%360;
  const R=alt>-1?1.02/Math.tan((alt+10.3/(alt+5.11))*D2R)/60:0;
  return {alt:alt+R, az};
}
// Lokal tid -> UTC (ms)
function utc(date,time,tz){ const [y,m,d]=String(date).split('-').map(Number), [h,mi]=String(time||'12:00').split(':').map(Number);
  const u=Date.UTC(y,m-1,d,h||0,mi||0); return u-tzOffsetMin(u,tz)*6e4; }
export function himmellegeme({date,time,lat,lon,tz='Europe/Oslo',kilde='sol'}){
  const ms=utc(date,time,tz);
  if(kilde==='maane'){ const {alt,az}=moonAltAz(ms,lat,lon); return {se:alt,saz:az}; }
  const {alt,az}=solAltAz(ms,lat,lon); return {se:alt,saz:az};
}
// Zoom 0–100: 0 = hele haloen langt unna (90° til kanten), 100 = tett på solen (20°). Logaritmisk, så hvert steg føles likt.
export const zoomGrader=z=>90*Math.pow(20/90,clamp(Number(z),0,100)/100);

export function tegn({se,saz,farge,u,kilde,zoom,styrke,cx=375,cy=450,R=322,pid='ha'}){
  const rmax=zoomGrader(zoom), k=R/rmax, P=projektor(se,saz,cx,cy,k), V=vinkler(se), C=lamCols(farge,u,kilde);
  const natt=u===U.natt, ce=Math.cos(se*D2R), g=styrke*(kilde==='maane'?.8:1), o=[], A=natt?.95:.9;
  const blurPx=Math.max(.6,.22*k);
  // 1 · 22°- og 46°-ringen: én radialgradient sentrert på solen, med farger summert over bølgelengdene
  const thMax=Math.min(rmax*1.5,64), stops=[];
  for(let th=0; th<=thMax+1e-6; ){
    let I=0, cw=0, c=[0,0,0];
    V.forEach((v,i)=>{ let h=0, x=th-v.d22; h+=(x>=0?Math.exp(-x/1.6):Math.exp(x/.25))*.55; x=th-v.d46; h+=(x>=0?Math.exp(-x/2.5):Math.exp(x/.4))*.13;
      const w=h*W[i], q=w*h*h; I+=w; cw+=q; c=c.map((z,j)=>z+q*C[i][j]); });   // fargen vektes skarpere (h³), så rødt innerst og blått ytterst synes
    const cc=cw>1e-9?c.map(z=>z/cw):C[5];
    const op=clamp(I*.95*g,0,A);
    stops.push(`<stop offset="${f3(th/thMax)}" stop-color="${rgb(cc)}" stop-opacity="${f3(op)}"/>`);
    const near=Math.min(...V.map(v=>Math.min(Math.abs(th-v.d22),Math.abs(th-v.d46))));
    th+=Math.max(near<2.5?.12:near<8?.4:1.2, .6/k);   // ikke finere enn ~0,6 px
  }
  const ring=`<radialGradient id="${pid}-r" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${f2(thMax*k)}">${stops.join('')}</radialGradient>`;
  o.push(`<circle cx="${cx}" cy="${cy}" r="${f2(thMax*k)}" fill="url(#${pid}-r)"/>`);
  // 2 · Horisontsirkelen (gjennom solen, parallell med horisonten): tynn hvit linje
  const pc=[]; let seg=[];
  for(let d=-180; d<=180; d+=1){ const [x,y,rho]=P(se,saz+d); if(rho<=rmax*1.5){ seg.push(`${f1(x)},${f1(y)}`); } else if(seg.length){ pc.push(seg); seg=[]; } }
  if(seg.length) pc.push(seg);
  const hv=natt?'#e8e2d6':u.ink;
  o.push(pc.filter(s=>s.length>1).map(s=>`<polyline points="${s.join(' ')}" fill="none" stroke="${hv}" stroke-opacity="${f2(clamp((natt?.28:.22)*g,0,.6))}" stroke-width="${f2(Math.max(.7,.28*k))}"/>`).join(''));
  const glow=[];
  // 3 · Sidesolene: på horisontsirkelen, litt utenfor 22°-ringen, rød innerst. Borte når solen står over 58°.
  if(se<58) for(const s of [-1,1]) V.forEach((v,i)=>{ if(v.dp==null) return;
    for(let j=0;j<18;j++){ const x=j*.45, daz=s*(v.dp+x)/ce, [px,py]=P(se,saz+daz), [qx,qy]=P(se,saz+daz+s*.5);
      const rot=deg(Math.atan2(qy-py,qx-px)), op=clamp(Math.exp(-x/2.2)*W[i]*.62*g,0,1);
      if(op<.01) continue;
      glow.push(`<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f2(.4*k)}" ry="${f2(1.25*k)}" transform="rotate(${f1(rot)} ${f1(px)} ${f1(py)})" fill="${rgb(C[i])}" fill-opacity="${f3(op)}"/>`); } });
  // 4 · Den sirkumzenitale buen: bare når solen står under 32°
  if(se<32) V.forEach((v,i)=>{ for(let d=-72; d<72; d+=3){ const op=clamp(Math.exp(-(((d+1.5)/45)**4))*W[i]*.75*g,0,1); if(op<.01) continue;
    const [x0,y0,r0]=P(90-v.zc,saz+d), [x1,y1]=P(90-v.zc,saz+d+3); if(r0>rmax*1.5) continue;
    glow.push(`<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${rgb(C[i])}" stroke-opacity="${f3(op)}" stroke-width="${f2(1.1*k)}"/>`); } });
  // 5 · 120°-sidesolene (hvite) og solsøylen ved lav sol
  if(se<50) for(const s of [-1,1]){ const [x,y,rho]=P(se,saz+s*120); if(rho<=rmax*1.5) glow.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f2(1.6*k)}" ry="${f2(1.1*k)}" fill="${hv}" fill-opacity="${f2(clamp(.3*g,0,.8))}"/>`); }
  if(se<15){ const [x0,y0]=P(se-6,saz), [x1,y1]=P(se+12,saz); glow.push(`<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${hv}" stroke-opacity="${f2(.35*(1-se/15)*g)}" stroke-width="${f2(.9*k)}" stroke-linecap="round"/>`); }
  o.push(`<g filter="url(#${pid}-b)">${glow.join('')}</g>`);
  // 6 · Solen eller månen i midten
  o.push(natt? `<circle cx="${cx}" cy="${cy}" r="${f2(Math.max(2.2,.32*k))}" fill="#f4efe4"/><circle cx="${cx}" cy="${cy}" r="${f2(Math.max(5,1.4*k))}" fill="#f4efe4" fill-opacity=".14"/>`
             : `<circle cx="${cx}" cy="${cy}" r="${f2(Math.max(3,.75*k))}" fill="none" stroke="${u.ink}" stroke-width="${f2(Math.max(1,.16*k))}"/>`);
  // Mykt kantfall: ved hel halo en sirkel som tones ut i papiret, ved tett zoom fyller himmelen hele kvadratet
  const fill=clamp((58-rmax)/22,0,1), mr=R*(1+fill*.45);
  const mask=`<radialGradient id="${pid}-mg" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${f2(mr)}"><stop offset="${f2(.86+fill*.1)}" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>`
    +`<mask id="${pid}-m" maskUnits="userSpaceOnUse" x="${cx-R}" y="${cy-R}" width="${2*R}" height="${2*R}"><rect x="${cx-R}" y="${cy-R}" width="${2*R}" height="${2*R}" fill="url(#${pid}-mg)"/></mask>`
    +`<filter id="${pid}-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(blurPx)}"/></filter>`;
  return {defs:ring+mask, body:`<g mask="url(#${pid}-m)">${o.join('')}</g>`, rmax};
}

export function haloInfo(a){ const {se,saz}=himmellegeme(a); return {se,saz,dogs:se<58,cza:se<32,up:se>0}; }
const dagdel=h=>h<5?'night':h<12?'morning':h<17?'day':h<22?'evening':'night';

export const MOTIVER=['en','tre','maaneder','fullmaaner','to','timer'];
export const MOTIV_NAVN={en:'One halo',tre:'Three moments',maaneder:'Your day, every month',fullmaaner:'The year’s full moons',to:'Two of you',timer:'Hour by hour'};
const okD=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')), okT=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t||''));
const pad=n=>String(n).padStart(2,'0');
const TX=(x,y,s,t,f,op=.75,anchor='middle')=>`<text x="${f1(x)}" y="${f1(y)}" font-family="Inter" font-weight="500" font-size="${s}" letter-spacing="${f2(s*.2)}" text-anchor="${anchor}" fill="${f}" fill-opacity="${op}">${esc(String(t).toUpperCase())}</text>`;
// Én celle: haloen hvis sol/måne er over horisonten, ellers en tynn stiplet ring (ærlig: ingen halo da)
function celle(a,o){
  const {se,saz}=himmellegeme(a);
  if(se<=0) return {defs:'',body:`<circle cx="${o.cx}" cy="${o.cy}" r="${f1(o.R*.34)}" fill="none" stroke="${o.u.ink}" stroke-opacity=".25" stroke-width=".8" stroke-dasharray="2 4"/>`,se,ned:true};
  return {...tegn({se,saz,farge:o.farge,u:o.u,kilde:a.kilde||'sol',zoom:o.zoom,styrke:o.styrke,cx:o.cx,cy:o.cy,R:o.R,pid:o.pid}),se};
}
const rute=i=>[135+(i%3)*240, 150+Math.floor(i/3)*205];
// Høyeste time for månen natten etter en dato (18–06)
function maaneTopp(date,lat,lon,tz){ let best=null;
  for(let h=18;h<=30;h++){ const d=h>=24?new Date(Date.parse(date+'T00:00:00Z')+864e5).toISOString().slice(0,10):date, t=`${pad(h%24)}:00`;
    const {se}=himmellegeme({date:d,time:t,lat,lon,tz,kilde:'maane'}); if(!best||se>best.se) best={se,date:d,time:t}; }
  return best; }
// Soloppgang og solnedgang (lokal time, desimal) ved å lete time for time
function solOppNed(date,lat,lon,tz){ let opp=null, ned=null, prev=null;
  for(let m=0;m<=24*60;m+=10){ const t=`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`, {se}=himmellegeme({date,time:t,lat,lon,tz});
    if(prev!=null){ if(prev<=0&&se>0&&opp==null) opp=m/60; if(prev>0&&se<=0) ned=m/60; } prev=se; }
  return {opp,ned}; }

export function halo({motiv='en', navn='', place, lat, lon, tz='Europe/Oslo', date, time='12:00', time2='', time3='', merker='', date2='', place2=null,
                      kilde='sol', uttrykk='papir', farge='spekter', sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  if(!okD(date)) throw new Error('date');
  const mv=MOTIVER.includes(motiv)?motiv:'en', u=U[uttrykk]||U.papir, fg=FARGE_NAVN[farge]?farge:'spekter', kl=kilde==='maane'?'maane':'sol';
  const zoom=formVal('halo','f1',F1), styrke=formVal('halo','f2',F2), O={u,farge:fg,zoom,styrke};
  const [Y,M,D]=String(date).split('-').map(Number), l=lang(sprak)?sprak:'en', nv=String(navn||'').trim(), hh=String(time||'12:00').slice(0,5), ink=u.ink;
  const c=coords?coord(lat,lon):'';
  let parts=[], l1, l2, l3;
  if(mv==='en'){
    const {se,saz}=himmellegeme({date,time:hh,lat,lon,tz,kilde:kl});
    if(se<=0) throw new Error(kl==='maane'?'moondown':'sundown');
    parts.push(tegn({se,saz,farge:fg,u,kilde:kl,zoom,styrke}));
    l1=nv||(kl==='maane'?'The halo around your moon':`The halo of your ${dagdel(+hh.slice(0,2))}`);
    l2=`${nv?place+' · ':''}${dateIn(l,Y,M,D)} · ${hh}`;
    l3=`${kl==='maane'?'Moon':'Sun'} ${se.toFixed(1)}° high${c?' · '+c:nv?'':' · '+place}`;
  } else if(mv==='tre'){
    const tider=[hh,time2,time3].filter(okT); if(tider.length<2) throw new Error('time');
    const navnene=String(merker||'').split(',').map(x=>x.trim()).filter(Boolean), n=tider.length, step=n===3?265:330, y0=n===3?170:250;
    tider.forEach((t,i)=>{ const cy=y0+i*step, p=celle({date,time:t,lat,lon,tz,kilde:kl},{...O,cx:330,cy,R:125,pid:'t'+i});
      p.body+=(navnene[i]?TX(505,cy-4,10,navnene[i].slice(0,28),ink,.85,'start'):'')+TX(505,cy+(navnene[i]?16:4),9,p.ned?`${t} · ${kl==='maane'?'moon':'sun'} down`:`${t} · ${kl==='maane'?'moon':'sun'} ${p.se.toFixed(0)}°`,ink,.55,'start'); parts.push(p); });
    l1=nv||place; l2=`${nv?place+' · ':''}${dateIn(l,Y,M,D)}`; l3=n===3?'Three moments of our day':'Two moments of our day'; if(c) l3+=' · '+c;
  } else if(mv==='maaneder'){
    const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    for(let i=0;i<12;i++){ const m=((M-1+i)%12)+1, y=Y+Math.floor((M-1+i)/12), dd=Math.min(D,new Date(Date.UTC(y,m,0)).getUTCDate()), [cx,cy]=rute(i);
      const p=celle({date:`${y}-${pad(m)}-${pad(dd)}`,time:hh,lat,lon,tz,kilde:'sol'},{...O,cx,cy,R:92,pid:'m'+i});
      p.body+=TX(cx,cy+106,8,p.ned?`${dd} ${MN[m-1]} · sun down`:`${dd} ${MN[m-1]} · ${p.se.toFixed(0)}°`,ink); parts.push(p); }
    l1=nv||place; l2=`${nv?place+' · ':''}The ${D}${D%10===1&&D!==11?'st':D%10===2&&D!==12?'nd':D%10===3&&D!==13?'rd':'th'} of every month at ${hh}`;
    l3=`From ${dateIn(l,Y,M,D)}${c?' · '+c:''}`;
  } else if(mv==='fullmaaner'){
    const fms=fullMoons(Y,lat,lon,tz).slice(0,12);
    fms.forEach((fm,i)=>{ const b=maaneTopp(fm.date,lat,lon,tz), [cx,cy]=rute(i), [,mm,dd]=fm.date.split('-').map(Number);
      const p=celle({date:b.date,time:b.time,lat,lon,tz,kilde:'maane'},{...O,cx,cy,R:92,pid:'f'+i});
      p.body+=TX(cx,cy+106,8,p.ned?`${dd}.${mm} · moon low`:`${dd}.${mm} · ${p.se.toFixed(0)}°`,ink); parts.push(p); });
    l1=nv||`${place} ${Y}`; l2=`${nv?place+' · ':''}Every full moon of ${Y} and its halo`; l3=`When the moon stands highest${c?' · '+c:''}`;
  } else if(mv==='to'){
    if(!okD(date2)||!place2) throw new Error('date');
    const t2=okT(time2)?time2:'12:00', [Y2,M2,D2]=date2.split('-').map(Number), navn2=String(merker||'').split(/\s*(?:&|,| and )\s*/).filter(Boolean);
    const a=celle({date,time:hh,lat,lon,tz,kilde:kl},{...O,cx:200,cy:430,R:150,pid:'d0'}), b=celle({date:date2,time:t2,lat:place2.lat,lon:place2.lon,tz:place2.tz,kilde:kl},{...O,cx:550,cy:430,R:150,pid:'d1'});
    a.body+=TX(200,620,9,navn2[0]?`${navn2[0]} · ${place}`:place,ink,.85)+TX(200,640,8,`${dateIn(l,Y,M,D)} · ${hh}`,ink,.55);
    b.body+=TX(550,620,9,navn2[1]?`${navn2[1]} · ${place2.name}`:place2.name,ink,.85)+TX(550,640,8,`${dateIn(l,Y2,M2,D2)} · ${t2}`,ink,.55);
    parts=[a,b]; l1=nv||`${place} & ${place2.name}`; l2=kl==='maane'?'The moons of two days, side by side':'The halos of two days, side by side'; l3=coords?`${coord(lat,lon)} · ${coord(place2.lat,place2.lon)}`:'Two skies, one wall';
  } else {   // timer
    const {opp,ned}=solOppNed(date,lat,lon,tz); if(opp==null||ned==null||ned-opp<1) throw new Error('sundown');
    const n=12, st=(ned-opp)/(n-1);
    for(let i=0;i<n;i++){ const h=opp+.15+i*(st-.3/(n-1)), t=`${pad(Math.floor(h))}:${pad(Math.floor((h%1)*60/5)*5)}`, [cx,cy]=rute(i);
      const p=celle({date,time:t,lat,lon,tz},{...O,cx,cy,R:92,pid:'h'+i}); p.body+=TX(cx,cy+106,8,`${t} · ${p.ned?'sun down':p.se.toFixed(0)+'°'}`,ink); parts.push(p); }
    l1=nv||place; l2=`${nv?place+' · ':''}${dateIn(l,Y,M,D)}`; l3=`From sunrise to sunset${c?' · '+c:''}`;
  }
  const [vx,vw]=paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${u.bg}"/>`
    +`<defs>${parts.map(p=>p.defs).join('')}</defs>${parts.map(p=>p.body).join('')}`+footer(l1,l2,l3,ink)+`</svg>`;
}
