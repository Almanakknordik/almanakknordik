// «Colours of Your Sky» (6.12.2026): naturens egne farger på din dag og ditt sted, regnet ut med himmelfarge-modellen (himmel.js).
// Motiver: månen den natten (månens farge fra den står opp til den går ned), himmelen da du kom (hele himmelen sett nedenfra),
// døgnringen (himmelfargen hvert tiende minutt), årets kvelder (fargen rett over deg hver kveld i et år),
// bjørkeringer (bjørkens år, dag for dag, én ring per leveår, modellert fra daglig temperatur og nedbør).
// Ren vektor-SVG (stier, gradienter, feGaussianBlur), som resvg i ordre-workeren også tegner. Samme fil i js/ og worker/src/.
import { coord, footer, paperBox, dateIn, lang, esc, MONTHS } from './brand.js';
import { sky, transmit, spec2rgb, tonemap, calm, hex, lum, SUN, MOON_ALB, LAM } from './himmel.js';
import { solAltAz } from './halo.js';
import { moonAltAz, moonState, moonSvg } from './moon.js';
import { tzOffsetMin } from './dagen.js';

export const MOTIVER=['maane','himmel','dogn','kvelder','bjork','nordlys'];
export const MOTIV_NAVN={maane:'The moon that night',himmel:'The sky when you arrived',dogn:'A day of sky colours',kvelder:'Every evening of a year',bjork:'The birch of your years',nordlys:'Northern lights over your year'};
export const UTTRYKK_NAVN={natt:'Night',papir:'Paper'};
const UT={natt:{bg:'#0b0d14',ink:'#cdc6ba',base:[11/255,13/255,20/255]},papir:{bg:'#ebe5d6',ink:'#33332f',base:[235/255,229/255,214/255]}};
const D2R=Math.PI/180, f1=v=>+v.toFixed(1), f2=v=>+v.toFixed(2), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), pad=n=>String(n).padStart(2,'0');
const HAZE=.6;
const TX=(x,y,s,t,f,op=.75,anchor='middle')=>`<text x="${f1(x)}" y="${f1(y)}" font-family="Inter" font-weight="500" font-size="${s}" letter-spacing="${f2(s*.2)}" text-anchor="${anchor}" fill="${f}" fill-opacity="${op}">${esc(String(t).toUpperCase())}</text>`;
const lokal=(y,m,d,h,mi,tz)=>{const u=Date.UTC(y,m-1,d,h,mi); return u-tzOffsetMin(u,tz)*6e4;};
const ymd=s=>String(s).split('-').map(Number);
// Ringsektor (fra vinkel a0 til a1, grader med klokka fra toppen, radius r0–r1)
function sektor(cx,cy,r0,r1,a0,a1){ const p=(r,a)=>`${f1(cx+r*Math.sin(a*D2R))},${f1(cy-r*Math.cos(a*D2R))}`, big=a1-a0>180?1:0;
  return r0<=0?`M${cx},${cy}L${p(r1,a0)}A${f1(r1)},${f1(r1)} 0 ${big} 1 ${p(r1,a1)}Z`
    :`M${p(r0,a0)}L${p(r1,a0)}A${f1(r1)},${f1(r1)} 0 ${big} 1 ${p(r1,a1)}L${p(r0,a1)}A${f1(r0)},${f1(r0)} 0 ${big} 0 ${p(r0,a0)}Z`; }

// ---------- 1 · Månen den natten: farge fra den står opp til den går ned ----------
function maane({date,lat,lon,tz,u}){
  const [Y,M,D]=ymd(date), t0=lokal(Y,M,D,15,0,tz), pts=[];
  for(let i=0;i<=18*60;i+=6){ const ms=t0+i*6e4, {alt}=moonAltAz(ms,lat,lon); pts.push({ms,alt}); }
  // Den sammenhengende perioden over horisonten som når høyest
  const runs=[]; let cur=null; for(const p of pts){ if(p.alt>.3){ (cur??=[]).push(p); } else if(cur){ runs.push(cur); cur=null; } } if(cur) runs.push(cur);
  if(!runs.length) throw new Error('moondown');
  const vis=runs.reduce((a,b)=>Math.max(...b.map(p=>p.alt))>Math.max(...a.map(p=>p.alt))?b:a), amax=Math.max(...vis.map(p=>p.alt));
  const x0=95,x1=655,yb=760,yt=150, ta=vis[0].ms, tb=vis[vis.length-1].ms, span=Math.max(tb-ta,1), natt=u===UT.natt, o=[], glow=[];
  const sel=vis.filter((_,i)=>i%Math.max(1,Math.round(vis.length/24))===0);
  const ink=u.ink, rr=21, top=vis.reduce((a,b)=>b.alt>a.alt?b:a), ms0=moonState(top.ms);
  o.push(`<line x1="${x0-24}" y1="${yb+40}" x2="${x1+24}" y2="${yb+40}" stroke="${ink}" stroke-opacity=".5" stroke-width=".8"/>`);
  for(const p of sel){ const x=x0+(p.ms-ta)/span*(x1-x0), y=yb-p.alt/amax*(yb-yt), st=moonState(p.ms);
    const S=transmit(p.alt,HAZE).map((t,i)=>t*MOON_ALB[i]*SUN[i]), c=calm(tonemap(spec2rgb(S),5.5),.85), col=hex(c);
    if(natt) glow.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${rr*1.7}" fill="${col}" fill-opacity=".22"/>`);
    o.push(moonSvg(f1(x),f1(y),rr,st.elong,{lit:col,dark:natt?'#1d2029':'#d9d2c1'}));
    o.push(`<line x1="${f1(x)}" y1="${yb+34}" x2="${f1(x)}" y2="${yb+40}" stroke="${ink}" stroke-opacity=".5" stroke-width=".8"/>`); }
  const hm=ms=>{const d=new Date(ms+tzOffsetMin(ms,tz)*6e4); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;};
  o.push(TX(x0,yb+62,9,hm(ta),ink,.7)+TX(x1,yb+62,9,hm(tb),ink,.7));
  const defs=natt?`<filter id="nf-g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>`:'';
  return {body:(natt?`<g filter="url(#nf-g)">${glow.join('')}</g>`:'')+o.join(''), defs,
    info:`Moon ${Math.round(ms0.illum*100)}% lit · highest ${top.alt.toFixed(0)}° at ${hm(top.ms)}`};
}

// ---------- 2 · Himmelen da du kom: hele himmelen sett nedenfra (nord opp, øst til venstre) ----------
function himmel({date,time,lat,lon,tz,u}){
  const [Y,M,D]=ymd(date), [h,mi]=String(time).split(':').map(Number), ms=lokal(Y,M,D,h,mi,tz), {alt:se,az:saz}=solAltAz(ms,lat,lon);
  const cx=375, cy=440, R=300, NR=26, NA=72, cells=[];
  for(let i=0;i<NR;i++) for(let j=0;j<NA;j++){ const el=Math.max(90*(1-(i+.5)/NR),1), az=(j+.5)/NA*360; cells.push({i,j,el,az,L:sky(el,az-saz,se,{haze:HAZE})}); }
  const hi=cells.filter(c=>c.el>30), add=new Float64Array(18); for(const c of hi) c.L.forEach((v,k)=>add[k]+=v/hi.length*.35);
  for(const c of cells) c.L=c.L.map((v,k)=>v+add[k]);
  const Ys=cells.map(c=>lum(c.L)).sort((a,b)=>a-b), y50=Ys[Ys.length>>1], ex=.55/y50*Math.min(1,Math.pow(y50/.08,.12));
  const o=cells.map(c=>{ let col=calm(tonemap(spec2rgb(c.L).map(v=>Math.max(v,0)),ex),1.2); if(u===UT.papir) col=col.map(v=>v*.94+.02);
    const a0=-(c.j/NA*360), a1=-((c.j+1)/NA*360);   // øst til venstre: asimut mot klokka
    return `<path d="${sektor(cx,cy,c.i/NR*R,(c.i+1)/NR*R+.6,a1,a0+.6)}" fill="${hex(col)}"/>`; });
  const ink=u.ink, lab=[['N',0],['E',90],['S',180],['W',270]].map(([t,a])=>TX(cx+(R+24)*Math.sin(-a*D2R),cy-(R+24)*Math.cos(-a*D2R)+4,10,t,ink,.7)).join('');
  let sol=''; if(se>-1){ const rr=R*(1-Math.max(se,0)/90); sol=`<circle cx="${f1(cx+rr*Math.sin(-saz*D2R))}" cy="${f1(cy-rr*Math.cos(-saz*D2R))}" r="6" fill="none" stroke="#faf6ec" stroke-width="1.6"/>`; }
  const defs=`<clipPath id="nf-c"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><filter id="nf-b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3"/></filter>`;
  return {defs, body:`<g clip-path="url(#nf-c)"><g filter="url(#nf-b)">${o.join('')}</g></g>${sol}${lab}`,
    info:`Sun ${Math.abs(se).toFixed(1)}° ${se<0?'below':'above'} the horizon`};
}

// ---------- 3 · Døgnringen: himmelen mot solen hvert tiende minutt, horisonten ytterst, senit innerst ----------
function dogn({date,lat,lon,tz,u,navn,l}){
  const [Y,M,D]=ymd(date), cx=375, cy=440, R0=135, R1=305, NT=144, NE=16, els=Array.from({length:NE},(_,k)=>.5+k*(89.5/(NE-1)));
  const sl=[]; for(let i=0;i<NT;i++){ const ms=lokal(Y,M,D,0,i*10,tz), {alt:se}=solAltAz(ms,lat,lon), Ls=els.map(e=>sky(e,0,se,{haze:HAZE})); sl.push({Ls,Y:Math.max(...Ls.map(lum))}); }
  const Ymax=Math.max(...sl.map(s=>s.Y)), o=[];
  sl.forEach((s,i)=>{ const Yv=Math.max(s.Y,1e-12), ex=1/Yv*Math.pow(Yv/Ymax,.22), k=Math.min(1,Math.pow(Yv/Ymax,.08)*1.15);
    s.Ls.forEach((Lv,j)=>{ let c=calm(tonemap(spec2rgb(Lv),ex),1.25).map(v=>v*k); if(u===UT.papir) c=c.map((v,q)=>v*.9+[.08,.09,.12][q]);
      const r1=R1-j/NE*(R1-R0), r0=R1-(j+1)/NE*(R1-R0); o.push(`<path d="${sektor(cx,cy,r0-.4,r1+.4,i/NT*360,(i+1)/NT*360+.5)}" fill="${hex(c)}"/>`); }); });
  const ink=u.ink, hrs=[0,3,6,9,12,15,18,21].map(h=>TX(cx+(R1+22)*Math.sin(h/24*360*D2R),cy-(R1+22)*Math.cos(h/24*360*D2R)+4,9,pad(h),ink,.7)).join('');
  const midt=`<text x="${cx}" y="${cy-4}" font-family="Jost" font-weight="300" font-size="26" text-anchor="middle" fill="${ink}">${esc(navn||'')}</text>`+TX(cx,cy+22,9,dateIn(l,Y,M,D),ink,.7);
  const defs=`<filter id="nf-b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>`;
  return {defs, body:`<g filter="url(#nf-b)">${o.join('')}</g>${hrs}${midt}`, info:'Outer edge the horizon · inner edge straight up'};
}

// ---------- 4 · Årets kvelder: fargen rett over deg hver kveld, kl. 15–03 (normaltid hele året) ----------
let ZEN=null;
function zenit(){ if(ZEN) return ZEN; const els=[], Ls=[]; for(let e=-24;e<=60;e+=.5){ els.push(e); Ls.push(sky(90,0,e,{haze:HAZE})); }
  const Ys=Ls.map(lum), Ym=Math.max(...Ys); return ZEN={els,cols:Ls.map((Lv,k)=>{const Yv=Math.max(Ys[k],1e-12); return calm(tonemap(spec2rgb(Lv),1/Yv*Math.pow(Yv/Ym,.33)*.5),1.2);})}; }
function kvelder({date,lat,lon,tz,u,navn}){
  const [Y,M,D]=ymd(date), Z=zenit(), off=tzOffsetMin(Date.UTC(Y,0,15,12),tz), n=(Date.UTC(Y+1,0,1)-Date.UTC(Y,0,1))/864e5;
  const x0=95,x1=655,y0=120,y1=800, NS=49, rows=[], defs=[], base=UT.natt.base, step=2, rh=(y1-y0)/n*step;
  for(let i=0;i<n;i+=step){ const stops=[];
    for(let k=0;k<NS;k++){ const mm=15*60+k*15, ms=Date.UTC(Y,0,1+i)+(mm-off)*6e4, {alt}=solAltAz(ms,lat,lon), q=clamp(Math.round((alt+24)/.5),0,Z.els.length-1);
      const c=Z.cols[q].map((v,j)=>Math.max(v,base[j])); stops.push(`<stop offset="${f2(k/(NS-1))}" stop-color="${hex(c)}"/>`); }
    defs.push(`<linearGradient id="nf-k${i}" x1="0" x2="1" y1="0" y2="0">${stops.join('')}</linearGradient>`);
    rows.push(`<rect x="${x0}" y="${f1(y0+i/n*(y1-y0))}" width="${x1-x0}" height="${f1(rh+1.6)}" fill="url(#nf-k${i})"/>`); }
  const ink=u.ink, o=[];
  for(let h=15;h<=27;h+=3) o.push(TX(x0+(h-15)/12*(x1-x0),y0-12,8,pad(h%24),ink,.7));
  for(let m=0;m<12;m+=3){ const yy=y0+(Date.UTC(Y,m,1)-Date.UTC(Y,0,1))/864e5/n*(y1-y0); o.push(TX(x0-10,yy+8,8,MONTHS[m].slice(0,3),ink,.7,'end')); }
  const ym=y0+(Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5/n*(y1-y0);
  o.push(`<line x1="${x1+4}" y1="${f1(ym)}" x2="${x1+18}" y2="${f1(ym)}" stroke="${ink}" stroke-width=".9"/>`+TX(x1+22,ym+3,8,navn||`${D}.${M}`,ink,.85,'start'));
  return {defs:defs.join(''), body:`<g filter="url(#nf-s)">${rows.join('')}</g>${o.join('')}`, filt:`<filter id="nf-s" x="0" y="-2%" width="100%" height="104%"><feGaussianBlur stdDeviation="0 1.2"/></filter>`,
    info:'The sky straight above, 15:00 to 03:00'};
}

// ---------- 5 · Bjørkeringer: én ring per år, farge = bjørkens år dag for dag, bredde = sommerens varme ----------
// aar: {år: {tm:[døgnmiddel °C], pr:[nedbør mm]}} (fra data/vaer, samme åpne data som trykket)
const BARE=[156,144,128], SNOW=[226,226,220], BUD=[196,200,140], SUMMER=[104,128,98], GOLD=[206,166,92], RUSTC=[170,110,76];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function birchStates(tm,pr,prev){
  const n=tm.length; let g=0; const gdd=tm.map((t,i)=>g+=i>=59?Math.max(t-5,0):0);
  let bud=gdd.findIndex(v=>v>=90); if(bud<0) bud=150;
  const run=tm.map((_,i)=>{let s=0,c=0; for(let k=i-3;k<=i+3;k++) if(k>=0&&k<n){s+=tm[k];c++;} return s/c;});
  let aut=run.slice(213).findIndex(v=>v<9); aut=213+(aut<0?60:aut); const fall=aut+28;
  let s=0; if(prev) prev.tm.slice(-60).forEach((t,i)=>{ const p=prev.pr.slice(-60)[i]; s=Math.max(0,s+(t<.5?p:0)-Math.max(t,0)*3); });
  const snow=tm.map((t,i)=>s=Math.max(0,s+(t<.5?pr[i]:0)-Math.max(t,0)*3));
  return {gdd:gdd[n-1],bud,aut,fall,snow};
}
function birchCol(i,{bud,aut,fall},sn){
  let c; if(i<bud||i>fall+6) c=BARE; else if(i<bud+18) c=mix(BUD,SUMMER,(i-bud)/18); else if(i<aut) c=SUMMER;
  else if(i<aut+14) c=mix(SUMMER,GOLD,(i-aut)/14); else if(i<=fall) c=mix(GOLD,RUSTC,(i-aut-14)/(fall-aut-14+1e-6)); else c=mix(RUSTC,BARE,(i-fall)/6);
  const k=Math.min(1,sn/12); return mix(c,SNOW,k*.85);
}
function bjork({aar,u}){
  const yrs=Object.keys(aar).map(Number).filter(y=>Number.isFinite(y)&&y>=(aar.y0||0)).sort((a,b)=>a-b); if(yrs.length<2) throw new Error('nodata');
  const st=yrs.map(y=>birchStates(aar[y].tm,aar[y].pr,aar[y-1]));
  const wm=st.reduce((a,s)=>a+s.gdd,0)/st.length, w=st.map(s=>s.gdd/wm), cx=375, cy=440, Rmax=300, r0=14, sc=(Rmax-r0)/w.reduce((a,b)=>a+b,0), o=[];
  let r=r0; o.push(`<circle cx="${cx}" cy="${cy}" r="${r0}" fill="${hex(BARE.map(v=>v*.9/255))}"/>`);
  st.forEach((s,k)=>{ const y=yrs[k], tm=aar[y].tm, n=tm.length, wr=w[k]*sc, rm=r+wr/2, step=4;
    for(let i=0;i<n;i+=step){ let c=[0,0,0]; for(let j=i;j<Math.min(n,i+step);j++){ const q=birchCol(j,s,s.snow[j]); c=c.map((v,t)=>v+q[t]/Math.min(step,n-i)); }
      const a0=i/n*360, a1=Math.min(n,i+step)/n*360+.4, p=(rr,a)=>`${f1(cx+rr*Math.sin(a*D2R))},${f1(cy-rr*Math.cos(a*D2R))}`;
      o.push(`<path d="M${p(rm,a0)}A${f1(rm)},${f1(rm)} 0 0 1 ${p(rm,a1)}" fill="none" stroke="${hex(c.map(v=>v/255))}" stroke-width="${f2(wr+.3)}"/>`); }
    r+=wr; o.push(`<circle cx="${cx}" cy="${cy}" r="${f2(r-.4)}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width=".7"/>`); });
  const ink=u.ink, lab=[['Jan',0],['Apr',3],['Jul',6],['Oct',9]].map(([t,m])=>TX(cx+(Rmax+22)*Math.sin(m/12*360*D2R),cy-(Rmax+22)*Math.cos(m/12*360*D2R)+4,9,t,ink,.7)).join('');
  const warm=yrs[w.indexOf(Math.max(...w))], early=yrs[st.reduce((b,s,k)=>s.bud<st[b].bud?k:b,0)];
  return {defs:'', body:o.join('')+lab, info:`${yrs[0]}–${yrs[yrs.length-1]} · warmest summer ${warm} · earliest spring ${early}`};
}
// Bjørkeringer trenger døgnverdier: les dem fra de ferdige værfilene (data/vaer/<sted>/<år>.bin, samme åpne data som trykket).
// hent(slug, år) -> Int16Array. Feltene: døgn d har 11 verdier, nedbør på plass 1 (×10), døgnmiddel på plass 5 (×10).
export async function bjorkData(slug,y0,y1,hent){ const aar={}; Object.defineProperty(aar,'y0',{value:y0});
  for(let y=Math.max(y0-1,1940);y<=y1;y++){ let a; try{ a=await hent(slug,y); }catch(_){ continue; }
    const n=(a.length-252)/11, tm=[], pr=[]; let ok=true;
    for(let d=0;d<n;d++){ const t=a[d*11+5], p=a[d*11+1]; if(t===-32768){ok=false;break;} tm.push(t/10); pr.push(p===-32768?0:p/10); }
    if(ok&&n>=365) aar[y]={tm,pr}; }
  return aar; }

// ---------- 6 · Nordlyset i ditt år: hver natt, hvor høyt nordlyset kunne nådd over nordhorisonten ----------
// kp: én tegn per natt (base 36, Kp×3, største verdi 15–06 UTC), fra GFZ Potsdam (CC BY 4.0), data/kp/<år>.txt (worker/verktoy/lag-kp.mjs).
// Forenklet modell: ovalens sørkant på geomagnetisk breddegrad 66° − 1,1·Kp, gardin 105–320 km, lyse sommernetter slukker den. Skyer er ikke med.
const geoLat=(lat,lon)=>{const p=80.7*D2R, l=-72.7*D2R, a=lat*D2R, b=lon*D2R; return Math.asin(Math.sin(a)*Math.sin(p)+Math.cos(a)*Math.cos(p)*Math.cos(b-l))/D2R;};
const linje=(l0,w=6)=>LAM.map(l=>Math.exp(-.5*(((l-l0)/w)**2)));
const norm3=c=>{const m=Math.max(...c,1e-9); return c.map(v=>Math.max(v,0)/m);};
function nordlys({date,lat,lon,tz,kp,u,navn}){
  const [Y,M,D]=ymd(date), n=(Date.UTC(Y+1,0,1)-Date.UTC(Y,0,1))/864e5; if(!kp||kp.length<n) throw new Error('nodata');
  const G5=norm3(spec2rgb(linje(557.7))), R6=norm3(spec2rgb(linje(630))), B4=norm3(spec2rgb(linje(427.8))), gl=geoLat(lat,lon), RE=6360e3;
  const x0=80,x1=670,yb=800, cw=(x1-x0)/n, px=640/90, defs=[], o=[]; let mark=null;
  for(let i=0;i<n;i++){ const k=parseInt(kp[i],36)/3; if(!(k>=2.7)) continue;
    const mid=Date.UTC(Y,0,1+i,23,59)-tzOffsetMin(Date.UTC(Y,0,1+i,23,59),tz)*6e4, se=solAltAz(mid,lat,lon).alt, dk=clamp((-se-4)/6,0,1); if(dk<=0) continue;
    const Dm=Math.max(66-1.1*k-gl,0)*111e3, el=h=>Math.atan2(h-Dm*Dm/(2*RE),Math.max(Dm,1))/D2R;
    let lo=el(105e3), top=el(320e3); if(top<=0) continue; if(Dm<80e3){lo=0;top=88;} top=Math.min(top,88); lo=Math.max(lo,0);
    const stops=[]; for(let q=0;q<=10;q++){ const f=q/10, h=105+f*215, wg=Math.exp(-(((h-125)/45)**2)), wr=Math.exp(-(((h-260)/70)**2))*(.6+k/9), wb=.15*Math.exp(-(((h-150)/60)**2));
      const c=norm3(G5.map((g,j)=>g*wg+R6[j]*wr+B4[j]*wb)), inten=Math.min(1,(wg+wr*.8)*Math.min(1,Math.pow(Math.max(k-2,0)/5,.8))*dk*(1-f*.45)*.95);
      stops.push(`<stop offset="${f2(1-f)}" stop-color="${hex(calm(c,.42))}" stop-opacity="${f2(inten*.9)}"/>`); }
    defs.push(`<linearGradient id="nf-n${i}" x1="0" x2="0" y1="0" y2="1">${stops.reverse().join('')}</linearGradient>`);
    const yt=yb-top*px, yl=yb-lo*px; o.push(`<rect x="${f1(x0+i*cw)}" y="${f1(yt)}" width="${f2(cw+.5)}" height="${f1(Math.max(yl-yt,1))}" fill="url(#nf-n${i})"/>`);
    if(i===(Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5) mark={x:x0+i*cw,y:yt,k}; }
  const ink=u.ink, ax=[`<line x1="${x0}" y1="${yb+6}" x2="${x1}" y2="${yb+6}" stroke="${ink}" stroke-opacity=".5" stroke-width=".8"/>`];
  for(let m=0;m<12;m++) ax.push(TX(x0+(Date.UTC(Y,m,1)-Date.UTC(Y,0,1))/864e5*cw+2,yb+26,8,MONTHS[m].slice(0,3),ink,.7,'start'));
  for(const e of [10,30,60,90]) ax.push(TX(x1+8,yb-e*px+3,7,`${e}°`,ink,.45,'start'));
  const di=(Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5, kd=parseInt(kp[di],36)/3;
  if(mark) ax.push(`<line x1="${f1(mark.x)}" y1="${f1(mark.y-24)}" x2="${f1(mark.x)}" y2="${f1(mark.y-8)}" stroke="${ink}" stroke-width=".8"/>`+TX(mark.x,mark.y-30,9,navn||`${D}.${M}`,ink,.85));
  return {defs:defs.join('')+`<filter id="nf-a" x="-2%" y="-2%" width="104%" height="104%"><feGaussianBlur stdDeviation="1.6"/></filter>`, body:`<g filter="url(#nf-a)">${o.join('')}</g>${ax.join('')}`,
    info:`${dateIn('en',Y,M,D)}: Kp ${kd.toFixed(1)} · green and red oxygen, blue nitrogen`};
}
// Kp-tegn for ett år: hent(år) -> tekst (data/kp/<år>.txt)
export async function nordlysData(y,hent){ try{ return String(await hent(y)).trim(); }catch(_){ return null; } }

export function naturfarger({motiv='maane', navn='', place, lat, lon, tz='Europe/Oslo', date, time='12:00', uttrykk='natt', sprak='en', coords=true, size='50x70', aar=null, kp=null}){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))) throw new Error('date');
  const mv=MOTIVER.includes(motiv)?motiv:'maane', u=UT[uttrykk]||UT.natt, l=lang(sprak)?sprak:'en', nv=String(navn||'').trim(), [Y,M,D]=ymd(date), c=coords?coord(lat,lon):'';
  let r, l1, l2, l3;
  if(mv==='maane'){ r=maane({date,lat,lon,tz,u}); l1=nv||'The moon that night'; l2=`${place} · ${dateIn(l,Y,M,D)}`; l3=r.info+(c?' · '+c:''); }
  else if(mv==='himmel'){ r=himmel({date,time,lat,lon,tz,u}); l1=nv||'The sky when you arrived'; l2=`${place} · ${dateIn(l,Y,M,D)} · ${String(time).slice(0,5)}`; l3=r.info+(c?' · '+c:''); }
  else if(mv==='dogn'){ r=dogn({date,lat,lon,tz,u,navn:nv,l}); l1='A day of sky colours'; l2=`${place} · every ten minutes${c?' · '+c:''}`; l3=r.info; }
  else if(mv==='kvelder'){ r=kvelder({date,lat,lon,tz,u,navn:nv}); l1=nv?`Every evening of ${nv}’s ${Y}`:`Every evening of ${Y}`; l2=`${place}${c?' · '+c:''}`; l3=r.info; }
  else if(mv==='nordlys'){ r=nordlys({date,lat,lon,tz,kp,u,navn:nv}); l1=nv?`Northern lights over ${nv}’s ${Y}`:`Northern lights over ${Y}`; l2=`${place}${c?' · '+c:''} · how high it could reach`; l3=r.info; }
  else { if(!aar) throw new Error('nodata'); r=bjork({aar,u}); l1=nv||'The birch of your years'; l2=`${place}${c?' · '+c:''}`; l3=r.info; }
  const [vx,vw]=paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${u.bg}"/>`
    +`<defs>${r.defs}${r.filt||''}</defs>${r.body}`+footer(l1,l2,l3,u.ink)+`</svg>`;
}
