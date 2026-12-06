// «Your Halo» (6.12.2026): halosystemet slik iskrystaller ville tegnet det rundt solen (eller månen) på din dag, ditt sted, ditt klokkeslett.
// Geometrien er regnet ut: brytning i sekskantede iskrystaller (n_is = 1,3020 + 3100/λ²), plassert etter ekte sol-/månehøyde.
// 22°- og 46°-ringen, sidesolene (forsvinner over 58°), den sirkumzenitale buen (bare under 32°), horisontsirkelen, 120°-sidesolene, solsøylen (lav sol).
// Bildet er sentrert på solen (asimutal ekvidistant), så hver ring blir en hel sirkel. Zoom (f1) velger hvor mye av himmelen som vises.
// Ren vektor-SVG (radialgradient, ellipser, linjer, feGaussianBlur), som resvg i ordre-workeren også tegner. Samme fil i js/ og worker/src/.
// Ærlig: plakaten viser hva iskrystaller ville tegnet, ikke at det faktisk var halo den dagen.
import { coord, footer, paperBox, dateIn, lang } from './brand.js';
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
    th+=near<2.5?.12:near<8?.4:1.2;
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

export function halo({navn='', place, lat, lon, tz='Europe/Oslo', date, time='12:00', kilde='sol', uttrykk='papir', farge='spekter', sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))) throw new Error('date');
  const u=U[uttrykk]||U.papir, fg=FARGE_NAVN[farge]?farge:'spekter', kl=kilde==='maane'?'maane':'sol';
  const {se,saz}=himmellegeme({date,time,lat,lon,tz,kilde:kl});
  if(se<=0) throw new Error(kl==='maane'?'moondown':'sundown');
  const zoom=formVal('halo','f1',F1), styrke=formVal('halo','f2',F2);
  const r=tegn({se,saz,farge:fg,u,kilde:kl,zoom,styrke});
  const [Y,M,D]=String(date).split('-').map(Number), l=lang(sprak)?sprak:'en', nv=String(navn||'').trim(), hh=String(time).slice(0,5);
  const l1=nv||(kl==='maane'?'The halo around your moon':`The halo of your ${dagdel(+hh.slice(0,2))}`);
  const l2=`${nv?place+' · ':''}${dateIn(l,Y,M,D)} · ${hh}`;
  const l3=`${kl==='maane'?'Moon':'Sun'} ${se.toFixed(1)}° high${coords?' · '+coord(lat,lon):nv?'':' · '+place}`;
  const [vx,vw]=paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${u.bg}"/>`
    +`<defs>${r.defs}</defs>${r.body}`+footer(l1,l2,l3,u.ink)+`</svg>`;
}
