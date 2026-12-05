// «Lanes of Light» (5.12.2026): Fjord-linjen fra Blade Runner 2099-inspirasjonen (gel-bånd, glød, diptyk, papir).
// Fire motiver: dine fullmåner (én bane per leveår), to steder (diptyk), årets månelys (skive av 365 linjer), årets dagslys (fargefelt).
// Uttrykk: natt (glød på mørkt) eller papir (blekk på krem). Farge: Fjord (blå, salvie, sand, leire) eller én tone.
// Ren vektor-SVG med filtre (feGaussianBlur, feTurbulence), som resvg i ordre-workeren også tegner. Samme fil i js/ og worker/src/.
// Sol: dayLength() (NOAA, refraksjon). Måne: moonState() (Meeus) og fullMoons() (lokal kveld).
import { coord, footer, paperBox, dateIn, lang, esc } from './brand.js';
import { dayLength } from './naturmatte.js';
import { moonState } from './moon.js';
import { fullMoons } from './fullmaaner.js';
import { tzOffsetMin } from './dagen.js';

export const MOTIVER=['moons','two','disc','field'];
export const MOTIV_NAVN={moons:'Your full moons',two:'Two places',disc:'The year’s moonlight',field:'The year’s daylight'};
const FJORD=[[70,95,125],[105,135,128],[185,165,128],[196,138,118]];
const UTTRYKK={natt:{bg:'#0b0d14',ink:'#cdc6ba',mono:[207,201,189],hi:'#f2eadc'},papir:{bg:'#ebe5d6',ink:'#33332f',mono:[61,62,65],hi:'#33332f'}};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ymd=s=>String(s||'').split('-').map(Number);
const okDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const yearDays=y=>(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/864e5;
const doy=(y,m,d)=>(Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/864e5;   // 0 = 1. januar
const f1=v=>+v.toFixed(1), f2=v=>+v.toFixed(2);
function cmap(t){ t=clamp(t,0,1)*(FJORD.length-1); const i=Math.min(Math.floor(t),FJORD.length-2), f=t-i, a=FJORD[i], b=FJORD[i+1]; return a.map((v,k)=>v+(b[k]-v)*f); }
const rgb=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,255))).join(',')})`;
// Farge for et bånd: t = plass i paletten (0–1), k = styrke (0–1). Natt: lys som skrues ned. Papir: blekk som blir svakere.
function farge(U,farge,t,k){
  const c=farge==='entone'?U.mono:cmap(t);
  return U===UTTRYKK.natt ? {fill:rgb(c.map(v=>v*k))} : {fill:rgb(farge==='entone'?c:c.map(v=>v*.82)),op:f2(clamp(.12+.88*k,0,1))};
}
const rect=(x,y,w,h,f)=>`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(Math.max(.2,w))}" height="${f2(Math.max(.2,h))}" fill="${f.fill}"${f.op!=null&&f.op<1?` fill-opacity="${f.op}"`:''}/>`;
const T=(x,y,s,txt,fill,anchor='middle',op=.8)=>`<text x="${f1(x)}" y="${f1(y)}" font-family="Inter" font-weight="500" font-size="${s}" letter-spacing="${f2(s*.2)}" text-anchor="${anchor}" fill="${fill}" fill-opacity="${op}">${esc(String(txt).toUpperCase())}</text>`;

// Glød (natt) og blekk som flyter litt (papir). Kornet ligger over hele arket, som på trykkene fra Blade Runner-runden.
function defs(U,r1,r2){
  const natt=U===UTTRYKK.natt;
  return `<defs><filter id="lb-g" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">`
    +`<feGaussianBlur in="SourceGraphic" stdDeviation="${r2}" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="${r1}" result="a"/>`
    +`<feComposite in="a" in2="b" operator="arithmetic" k2="${natt?.9:.5}" k3="${natt?1.2:.35}" result="ab"/>`
    +`<feComposite in="SourceGraphic" in2="ab" operator="arithmetic" k2="${natt?.45:.75}" k3="1"/></filter>`
    +`<filter id="lb-k" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/>`
    +`<feColorMatrix values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 0 1"/></filter></defs>`;
}
// Dagslys normert til stedets korteste og lengste dag (0–1), så fargen følger lyset uansett breddegrad
function lysSkala(lat,lon,tz,y){
  const a=dayLength(lat,lon,y,6,21,tz), b=dayLength(lat,lon,y,12,21,tz), mx=Math.max(a,b), mn=Math.min(a,b);
  return h=>mx-mn<.01?.5:(h-mn)/(mx-mn);
}
const lokal23=(y,m,d,tz)=>{const u=Date.UTC(y,m-1,d,23); return u-tzOffsetMin(u,tz)*6e4;};

// ---------- 1 · Dine fullmåner: én bane per leveår, hver fullmåne et bånd på sin dato ----------
function moons({born,until,lat,lon,tz,U,fg}){
  const [by,bm,bd]=ymd(born), last=clamp(Number(until)||by,by,by+110), yrs=[]; for(let y=by;y<=last;y++) yrs.push(y);
  const x0=115,x1=640,y0=110,y1=800, lw=(x1-x0)/yrs.length, pad=Math.min(lw*.17,6), skala=lysSkala(lat,lon,tz,by), o=[], born0=doy(by,bm,bd);
  const bh=clamp(lw*.18,1.2,3);
  yrs.forEach((y,i)=>{ const lx=x0+i*lw+pad, w=lw-2*pad;
    for(const fm of fullMoons(y,lat,lon,tz)){ const [Y,M,D]=ymd(fm.date); if(Y===by&&doy(Y,M,D)<born0) continue;
      const yy=y0+(doy(Y,M,D)+.5)/yearDays(Y)*(y1-y0);
      o.push(rect(lx,yy-bh,w,2*bh,farge(U,fg,skala(dayLength(lat,lon,Y,M,D,tz)),.8))); } });
  const ink=U.ink, by0=y0+(born0+.5)/yearDays(by)*(y1-y0), step=yrs.length>40?10:yrs.length>16?5:yrs.length>10?2:1, ax=[];
  yrs.forEach((y,i)=>{ if(i%step===0||i===yrs.length-1&&yrs.length<=10) ax.push(T(x0+(i+.5)*lw,y1+26,9,y,ink)); });
  for(const [m,s] of [[1,'Jan'],[4,'Apr'],[7,'Jul'],[10,'Oct']]) ax.push(T(x0-14,y0+doy(2027,m,1)/365*(y1-y0)+3,8,s,ink,'end'));
  ax.push(`<rect x="${f2(x0+pad-8)}" y="${f2(by0-.6)}" width="${f2(lw-2*pad+16)}" height="1.2" fill="${U.hi}"/>`);
  return {motiv:o.join(''), over:ax.join(''), r:[1.6,9]};
}
// ---------- 2 · To steder: dagslyset i hvert sted speilet om en midtlinje, én strek per uke; dagen krysser ----------
function two({date,lat,lon,tz,p2,U,fg}){
  const [Y,M,D]=ymd(date), n=yearDays(Y), top=95, bot=815, rh=(bot-top)/n, cx=375, sc=140/12, o=[];
  for(let i=0;i<n;i++){ const t=new Date(Date.UTC(Y,0,1+i)); if(t.getUTCDay()!==0) continue;
    const m=t.getUTCMonth()+1, d=t.getUTCDate(), a=dayLength(lat,lon,Y,m,d,tz)*sc, b=dayLength(p2.lat,p2.lon,Y,m,d,p2.tz)*sc, y=top+i*rh, f=farge(U,fg,i/(n-1),.75);
    o.push(rect(cx-5-a,y,a,1.5,f), rect(cx+5,y,b,1.5,f)); }
  const yw=top+doy(Y,M,D)*rh, w=Math.max(dayLength(lat,lon,Y,M,D,tz),dayLength(p2.lat,p2.lon,Y,M,D,p2.tz))*sc+20;
  const ink=U.ink, over=`<rect x="${f2(cx-5-w)}" y="${f2(yw)}" width="${f2(2*w+10)}" height="1.8" fill="${U.hi}"/>`
    +T(cx+w+18,yw+3.5,8.5,`${String(D).padStart(2,'0')}.${String(M).padStart(2,'0')}`,ink,'start');
  return {motiv:o.join(''), over, r:[1.5,13]};
}
// ---------- 3 · Årets månelys: månen som skive av årets netter, lysstyrken er månelyset kl. 23 ----------
function disc({year,tz,U,fg}){
  const Y=Number(year), n=yearDays(Y), cx=375, cy=455, R=290, rh=2*R/n, o=[];
  for(let i=0;i<n;i++){ const t=new Date(Date.UTC(Y,0,1+i)), y=cy-R+i*rh, dy=Math.abs(y+rh/2-cy), half=Math.sqrt(Math.max(0,R*R-dy*dy));
    const il=moonState(lokal23(Y,t.getUTCMonth()+1,t.getUTCDate(),tz)).illum;
    o.push(rect(cx-half,y,2*half,rh*.6,farge(U,fg,i/(n-1),.15+.85*il))); }
  return {motiv:o.join(''), over:'', r:[1,10]};
}
// ---------- 4 · Årets dagslys: dagene som et mykt fargefelt, fullmånene som tynne linjer ----------
function field({year,lat,lon,tz,U,fg}){
  const Y=Number(year), n=yearDays(Y), x0=75, x1=675, y0=90, y1=840, skala=lysSkala(lat,lon,tz,Y), o=[], cw=(x1-x0)/n;
  for(let i=0;i<n;i+=2){ const t=new Date(Date.UTC(Y,0,1+i)), h=dayLength(lat,lon,Y,t.getUTCMonth()+1,t.getUTCDate(),tz), top=y1-h/24*(y1-y0);
    const f=farge(U,fg,skala(h),U===UTTRYKK.natt?(fg==='entone'?.55:.85):(fg==='entone'?.26:.62)); o.push(rect(x0+i*cw,top,2*cw+.3,y1-top,f)); }
  const lines=fullMoons(Y,lat,lon,tz).map(fm=>{const [,m,d]=ymd(fm.date), x=x0+(doy(Y,m,d)+.5)*cw;
    return `<rect x="${f2(x-.5)}" y="${y0+20}" width="1" height="${y1-y0-40}" fill="${U===UTTRYKK.natt?'#58565a':'#9a9894'}"/>`;}).join('');
  return {motiv:`<g filter="url(#lb-f)">${o.join('')}</g>`, over:lines, r:[.5,3], felt:true};
}

export async function lysbaner({motiv='moons', uttrykk='natt', farge:fg='fjord', navn='', place, lat, lon, tz='Europe/Oslo', born, until, date, year, place2, sprak='en', coords=true, size='50x70'}){
  const U=UTTRYKK[uttrykk]||UTTRYKK.natt, mv=MOTIVER.includes(motiv)?motiv:'moons', F=fg==='entone'?'entone':'fjord', l=lang(sprak)?sprak:'en';
  const nv=String(navn||'').trim(); let r, l1, l2, l3;
  const c=coords?coord(lat,lon):null;
  if(mv==='moons'){
    if(!okDate(born)) throw new Error('born');
    const [by,bm,bd]=ymd(born); r=moons({born,until,lat,lon,tz,U,fg:F});
    l1=nv||place; l2=`Every full moon since ${dateIn(l,by,bm,bd)}`; l3=nv?(c?`${place} · ${c}`:place):c;
  } else if(mv==='two'){
    if(!okDate(date)||!place2) throw new Error('date');
    const [Y,M,D]=ymd(date); r=two({date,lat,lon,tz,p2:place2,U,fg:F});
    l1=nv||`${place} & ${place2.name}`; l2=`${place} and ${place2.name} · ${dateIn(l,Y,M,D)}`; l3=coords?`${coord(lat,lon)} · ${coord(place2.lat,place2.lon)}`:null;
    r.over+=T(375-150,72,9,place,U.ink)+T(375+150,72,9,place2.name,U.ink);
  } else if(mv==='disc'){
    r=disc({year,tz,U,fg:F}); l1=nv||`${place} ${year}`; l2=`${yearDays(+year)} nights · light is the moon, colour is the season`; l3=nv?(c?`${place} ${year} · ${c}`:`${place} ${year}`):c;
  } else {
    r=field({year,lat,lon,tz,U,fg:F}); l1=nv||`${place} ${year}`; l2='The year’s daylight · lines are the full moons'; l3=nv?(c?`${place} ${year} · ${c}`:`${place} ${year}`):c;
  }
  const [vx,vw]=paperBox(size);
  const blur=r.felt?`<filter id="lb-f" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="26"/></filter>`:'';
  const body=r.felt?r.motiv:`<g filter="url(#lb-g)">${r.motiv}</g>`;   // fargefeltet er allerede uskarpt
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${U.bg}"/>`
    +defs(U,r.r[0],r.r[1]).replace('</defs>',blur+'</defs>')+body+r.over
    +`<rect x="${vx}" width="${vw}" height="1050" filter="url(#lb-k)" opacity="${U===UTTRYKK.natt?.05:.07}"/>`
    +footer(l1,l2,l3,U.ink)+`</svg>`;
}
