// «Naturens matematikk», personlige utgaver (30.11.2026): Solspiral, Lyskart, Tidevann og Snøkrystall.
// Form fra ekte naturmatematikk, beregnet for kundens sted og dato. Samme kode tegner forhåndsvisningen og trykkfilen.
//  - Solspiral: årets dager i fyllotaksis (gyllen vinkel); prikkstørrelse = dagslengde; den valgte dagen i rust.
//  - Lyskart:   solhøyde over året (bredde) og døgnet (høyde, lokal normaltid) som høydekurver; dagen og klokkeslettet i rust.
//  - Tidevann:  årets 365 døgn som streker fra fjære til flo, rundt en ring; den valgte dagen i rust. Norske havner (Kartverket).
//  - Snøkrystall: Reiters vekstmodell (heksagonal celleautomat) styrt av døgnets middeltemperatur (Nakaya-diagrammet forenklet).
// Sola: sunpos() fra render.js (NOAA), samme som Solens buer og Dagen. Alle tider i stedets tidssone.
import { sunpos, sunel } from './render.js';
import { tzOffsetMin } from './dagen.js';
import { coord, footer, paperBox, lang, dateIn, RUST, RUST_DARK } from './brand.js';
import { SPEED, HARBOURS } from './tidevann-data.js';

// «Form»-brytere: se formspec.js (felles for alle konfiguratorene)
import { FORM, formVal } from './formspec.js';
export { FORM, formVal };

// Dempede, skandinaviske fargeveier: [papir, blekk, aksent]
export const NM_FARGER = { grafitt:['#ebe5d6','#33332f',RUST], mose:['#2c3a2e','#dfdcc6',RUST_DARK], natt:['#1f2a36','#e3dccb',RUST_DARK] };
const TXT = {
  en:{dl:(h,m)=>`${h} h ${m} min of daylight`, sun:(a)=>`sun ${Math.abs(a).toFixed(1)}° ${a<0?'below':'above'} the horizon`, spring:'spring tide', neap:'neap tide', noTide:'Tides are only available for the Norwegian coast.'},
  no:{dl:(h,m)=>`${h} t ${m} min dagslys`, sun:(a)=>`sola ${Math.abs(a).toFixed(1).replace('.',',')}° ${a<0?'under':'over'} horisonten`, spring:'springflo', neap:'nippflo'},
  sv:{dl:(h,m)=>`${h} h ${m} min dagsljus`, sun:(a)=>`solen ${Math.abs(a).toFixed(1).replace('.',',')}° ${a<0?'under':'över'} horisonten`, spring:'springflod', neap:'nippflod'},
  da:{dl:(h,m)=>`${h} t ${m} min dagslys`, sun:(a)=>`solen ${Math.abs(a).toFixed(1).replace('.',',')}° ${a<0?'under':'over'} horisonten`, spring:'springflod', neap:'nipflod'},
};
const T = s => TXT[s] || TXT.en;
const f1 = v => v.toFixed(1);
const ymd = s => s.split('-').map(Number);
const leap = y => (y%4===0&&y%100!==0)||y%400===0;
const pad = n => String(n).padStart(2,'0');
const num = (v,l) => l==='en' ? v.toFixed(1) : v.toFixed(1).replace('.',',');
const minus = s => s.replace('-','−');
// Lokal midnatt (UTC ms) for en dato i tidssonen
const localMidnight = (y,m,d,tz) => { const u=Date.UTC(y,m-1,d); return u - tzOffsetMin(u+12*3600e3,tz)*6e4; };
// Felles innpakning: papir, motiv og bunntekst; høyden er alltid 1050 (paperBox gir bredden per størrelse)
function wrap(size, bg, ink, body, l1, l2, l3){
  const [vx,vw]=paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${bg}"/>${body}${footer(l1,l2,l3,ink)}</svg>`;
}
const lines = (navn, place, lat, lon, coords, l2) => navn ? [navn, l2, coords?`${place} · ${coord(lat,lon)}`:place] : [place, l2, coords?coord(lat,lon):null];

// Husker de siste tunge beregningene, så skyvebryterne ikke regner alt på nytt for hvert bilde (31.12.2026). Endrer ikke tegningen.
const husk=(maks)=>{const m=new Map(); return (k,fn)=>{ if(!m.has(k)){ if(m.size>=maks) m.delete(m.keys().next().value); m.set(k,fn()); } return m.get(k); };};
// Dagslengde (timer) for én lokal dato: minutter med sola over −0,833° (refraksjon og solskive), steg på 2 min.
// Sola krysser grensen høyst et par ganger i døgnet, så vi leter opp kryssingene i stedet for å prøve alle 720 stegene.
export function dayLength(lat, lon, y, m, d, tz='Europe/Oslo'){
  const b=localMidnight(y,m,d,tz), el=i=>sunel(b+(2*i+1)*6e4,lat,lon), G=-0.833, S=24, P=[];   // i = 0…719
  for(let i=0;i<720;i+=S) P.push(i); P.push(719);
  const E=P.map(el), M=P.length;
  // Rundt en topp eller bunn kan sola så vidt krysse mellom to prøver: finn selve toppen og bunnen også
  for(let j=0;j<M;j++) for(const sg of [1,-1]){ if((E[j]>G)===(sg>0)||(j&&sg*E[j-1]>sg*E[j])||(j<M-1&&sg*E[j+1]>sg*E[j])) continue; let a=P[Math.max(0,j-1)], c=P[Math.min(M-1,j+1)];
    if(sg*(G-E[j])>1.5) continue;   // for langt unna til å nå grensen
    while(c-a>2){const q=(a+c)>>1; if(sg*el(q)<sg*el(q+1)) a=q; else c=q+1;}
    for(let i=a;i<=c;i++) if(!P.includes(i)) P.push(i); }
  P.sort((a,c)=>a-c); let n=0, fra=0, opp=el(0)>G;
  for(let j=1;j<P.length;j++){ const o=el(P[j])>G; if(o===opp) continue; let a=P[j-1], c=P[j]; while(c-a>1){const q=(a+c)>>1; if((el(q)>G)===opp) a=q; else c=q;}
    if(opp) n+=c-fra; fra=c; opp=o; }
  if(opp) n+=720-fra;
  return n*2/60;
}
const aarslengder=husk(4);
const dagslengder=(lat,lon,Y,N,tz)=>aarslengder(`${lat},${lon},${Y},${tz}`,()=>Array.from({length:N},(_,i)=>{const dt=new Date(Date.UTC(Y,0,1+i)); return dayLength(lat,lon,Y,dt.getUTCMonth()+1,dt.getUTCDate(),tz);}));

// ---------- Solspiral ----------
export function solspiral({navn='', place, lat, lon, date, tz='Europe/Oslo', farge='grafitt', sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  const k1=formVal('solspiral','f1',F1), rot=formVal('solspiral','f2',F2)*Math.PI/180;
  const [bg,ink,acc]=NM_FARGER[farge]||NM_FARGER.grafitt, [Y,M,D]=ymd(date), N=leap(Y)?366:365;
  const sel=Math.round((Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5);
  const GA=Math.PI*(3-Math.sqrt(5)), cx=375, cy=455, R=300, o=[]; let selL=0;
  const DL=dagslengder(lat,lon,Y,N,tz);
  for(let i=0;i<N;i++){const L=DL[i];
    const r=R*Math.sqrt((i+.5)/N), th=i*GA+rot, x=cx+r*Math.cos(th), yy=cy+r*Math.sin(th), me=i===sel; if(me) selL=L;
    o.push(L<0.02 ? `<circle cx="${f1(x)}" cy="${f1(yy)}" r="1.6" fill="none" stroke="${me?acc:ink}" stroke-width=".7"/>`
                  : `<circle cx="${f1(x)}" cy="${f1(yy)}" r="${((0.8+L*0.45)*k1+(me?1.5:0)).toFixed(2)}" fill="${me?acc:ink}"/>`);
    if(me) o.push(`<circle cx="${f1(x)}" cy="${f1(yy)}" r="17" fill="none" stroke="${acc}" stroke-width="1.1"/>`);}
  const l=lang(sprak)?sprak:'en', h=Math.floor(selL+1e-9), mi=Math.round((selL-h)*60);
  const [a,b,c]=lines(navn,place,lat,lon,coords,`${dateIn(l,Y,M,D)} · ${mi===60?T(l).dl(h+1,0):T(l).dl(h,mi)}`);
  return wrap(size,bg,ink,o.join(''),a,b,c);
}

// ---------- Lyskart (Lysets topografi) ----------
function contour(g,nx,ny,X,Y,L){let d='';for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const v=[g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]];const P=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],pts=[];
  for(const [a,c] of [[0,1],[1,2],[3,2],[0,3]]) if((v[a]-L)*(v[c]-L)<0){const t=(L-v[a])/(v[c]-v[a]),ii=P[a][0]+(P[c][0]-P[a][0])*t,jj=P[a][1]+(P[c][1]-P[a][1])*t;pts.push([X(ii),Y(jj)]);}
  for(let k=0;k+1<pts.length;k+=2) d+=`M${f1(pts[k][0])} ${f1(pts[k][1])}L${f1(pts[k+1][0])} ${f1(pts[k+1][1])}`;} return d;}
const rutenett=husk(3), grovnett=husk(3);
export function lyskart({navn='', place, lat, lon, date, hour=null, minute=0, tz='Europe/Oslo', farge='grafitt', sprak='en', coords=true, size='50x70', f1:F1, f2:F2, rask=false}){   // rask: grovere rutenett mens man drar i året (bare forhåndsvisning)
  const stp=Math.round(formVal('lyskart','f1',F1)), lw=formVal('lyskart','f2',F2), LV=[-18,-12,-6]; for(let v=0;v<=60;v+=stp) LV.push(v);
  const [bg,ink,acc]=NM_FARGER[farge]||NM_FARGER.grafitt, [Y,M,D]=ymd(date), N=leap(Y)?366:365;
  const std=tzOffsetMin(Date.UTC(Y,0,15),tz);                 // lokal normaltid (vintertid), så kurvene ikke hopper ved sommertid
  const x0=95, y0=110, W=560, H=730, o=[], X=i=>x0+i*W/(N-1), nk=`${lat},${lon},${Y},${std}`;
  const lag=(nx,ny)=>{const g=[], t0=Date.UTC(Y,0,1)-std*6e4, dx=(N-1)/(nx-1);
    for(let j=0;j<ny;j++){g[j]=new Float64Array(nx);const hr=j*24/(ny-1);for(let i=0;i<nx;i++)g[j][i]=sunel(t0+Math.round(i*dx)*864e5+hr*3600e3,lat,lon);}
    const d=new Map(); return L=>{if(!d.has(L)) d.set(L,contour(g,nx,ny,i=>x0+i*W/(nx-1),j=>y0+j*H/(ny-1),L)); return d.get(L);};};
  const kurve=rask?grovnett(nk,()=>lag(N===366?74:92,73)   /* hver 5. eller 4. dag, hvert 20. minutt */):rutenett(nk,()=>lag(N,193));
  for(const L of LV) o.push(`<path d="${kurve(L)}" fill="none" stroke="${ink}" stroke-width="${+((L===0?1.4:L<0?.6:.9)*lw).toFixed(3)}" stroke-opacity="${L<0?.5:1}"/>`);
  const sel=Math.round((Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5), px=X(sel), l=lang(sprak)?sprak:'en';
  o.push(`<line x1="${f1(px)}" x2="${f1(px)}" y1="${y0}" y2="${y0+H}" stroke="${acc}" stroke-width="1.1"/>`);
  let l2;
  if(hour!==null&&hour!==''){const ms=localMidnight(Y,M,D,tz)+(Number(hour)*60+Number(minute||0))*6e4, a=sunpos(ms,lat,lon)[1];
    const hs=(ms-Date.UTC(Y,M-1,D)+std*6e4)/3600e3;                 // klokkeslett i normaltid → plass på aksen
    o.push(`<circle cx="${f1(px)}" cy="${f1(y0+hs/24*H)}" r="6.5" fill="${acc}"/>`);
    l2=`${dateIn(l,Y,M,D)}, ${pad(hour)}:${pad(minute||0)} · ${T(l).sun(a)}`;}
  else {const L=dayLength(lat,lon,Y,M,D,tz),h=Math.floor(L),mi=Math.round((L-h)*60); l2=`${dateIn(l,Y,M,D)} · ${T(l).dl(h,mi)}`;}
  const [a,b,c]=lines(navn,place,lat,lon,coords,l2);
  return wrap(size,bg,ink,o.join(''),a,b,c);
}

// ---------- Tidevann ----------
const R_EARTH=6371;
const dist=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*R_EARTH*Math.asin(Math.sqrt(x));};
// Nærmeste havn med konstanter, innenfor 80 km
export function nearestHarbour(lat,lon){let best=null;for(const [k,h] of Object.entries(HARBOURS)){const dk=dist(lat,lon,h.pos[0],h.pos[1]);if(!best||dk<best.km)best={name:k,km:dk,...h};}return best&&best.km<=80?best:null;}
const tideAt=(h,ms)=>{const t=(ms-Date.UTC(2027,0,1))/3600e3;let v=0;for(const [k,[a,b]] of Object.entries(h.con)){const x=SPEED[k]*t*Math.PI/180;v+=a*Math.cos(x)+b*Math.sin(x);}return v;};
// Fjære og flo (cm) for hvert lokale døgn i året, kvarter for kvarter. Vinkelsummen (cos(a+b)) gir samme tall som tideAt() uten å regne cos på nytt.
const tidesett=husk(4);
const KV=96, kvart={};   // cos/sin for hvert kvarter i døgnet, per tidevannsledd
const aarsflo=(h,Y,N,tz)=>tidesett(`${h.name},${Y},${tz}`,()=>{
  const K=Object.entries(h.con).map(([k,[a,b]])=>{const w=SPEED[k]*Math.PI/180; const q=kvart[k]??=Array.from({length:KV},(_,i)=>[Math.cos(w*i/4),Math.sin(w*i/4)]); return {a,b,w,q};}), rg=[], v=new Float64Array(KV);
  for(let i=0;i<N;i++){const dt=new Date(Date.UTC(Y,0,1+i)), t=(localMidnight(Y,dt.getUTCMonth()+1,dt.getUTCDate(),tz)-Date.UTC(2027,0,1))/3600e3; v.fill(0);
    for(const {a,b,w,q} of K){const c=Math.cos(w*t), s=Math.sin(w*t), A=a*c+b*s, B=b*c-a*s; for(let k=0;k<KV;k++) v[k]+=A*q[k][0]+B*q[k][1];}
    let lo=1e9,hi=-1e9; for(let k=0;k<KV;k++){if(v[k]<lo)lo=v[k]; if(v[k]>hi)hi=v[k];} rg.push([lo,hi]);}
  return rg;});
export function tidevann({navn='', place, lat, lon, date, tz='Europe/Oslo', farge='natt', sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  const R0=formVal('tidevann','f1',F1), sw=formVal('tidevann','f2',F2);
  const h=nearestHarbour(lat,lon); if(!h) throw new Error('tide');
  const [bg,ink,acc]=NM_FARGER[farge]||NM_FARGER.natt, [Y,M,D]=ymd(date), N=leap(Y)?366:365;
  const sel=Math.round((Date.UTC(Y,M-1,D)-Date.UTC(Y,0,1))/864e5), cx=375, cy=455, R1=300, GM=170;
  const sq=x=>Math.sign(x)*Math.sqrt(Math.abs(x)/GM)*GM, m=(R0+R1)/2+20, s=(R1-R0)/2/GM*1.25, rg=aarsflo(h,Y,N,tz), o=[];
  rg.forEach(([lo,hi],i)=>{const th=2*Math.PI*i/N-Math.PI/2,ra=m+sq(lo)*s,rz=m+sq(hi)*s,me=i===sel;
    o.push(`<line x1="${f1(cx+ra*Math.cos(th))}" y1="${f1(cy+ra*Math.sin(th))}" x2="${f1(cx+rz*Math.cos(th))}" y2="${f1(cy+rz*Math.sin(th))}" stroke="${me?acc:ink}" stroke-width="${+((me?3:1.6)*sw).toFixed(3)}" stroke-linecap="round"/>`);});
  // Springflo/nippflo: dagens forskjell mot månedens (±7 døgn) største og minste
  const span=i=>rg[i][1]-rg[i][0], win=rg.map((_,i)=>i).filter(i=>Math.abs(i-sel)<=7), mx=Math.max(...win.map(span)), mn=Math.min(...win.map(span)), q=(span(sel)-mn)/(mx-mn||1);
  const l=lang(sprak)?sprak:'en', tag=q>=.8?` · ${T(l).spring}`:q<=.2?` · ${T(l).neap}`:'';
  const [a,b,c]=lines(navn,place,lat,lon,coords,`${dateIn(l,Y,M,D)}${tag}`);
  return wrap(size,bg,ink,o.join(''),a,b,c);
}

// ---------- Snøkrystall ----------
export function crystalParams(tc){const den=Math.exp(-(((tc+15)/5)**2));return {beta:.95-.6*den,gamma:den>.5?.0008:.003};}
const REITER={};   // samme temperatur gir samme krystall: regnes bare én gang (brytere tegner da straks)
export function reiter(beta,gamma,N=201,maxSteps=6000){ const key=`${beta},${gamma},${N},${maxSteps}`; return REITER[key]??=reiterCalc(beta,gamma,N,maxSteps); }
// Nettsiden dyrker krystallen i en egen tråd (js/krystall.js) og legger resultatet inn her
export const reiterKlar=tc=>{const {beta,gamma}=crystalParams(tc); return !!REITER[`${beta},${gamma},201,6000`];};
export const reiterInn=(tc,R)=>{const {beta,gamma}=crystalParams(tc); REITER[`${beta},${gamma},201,6000`]=R;};
function reiterCalc(beta,gamma,N,maxSteps){
  const c=(N-1)/2,NN=N*N;let s=new Float64Array(NN).fill(beta);s[c*N+c]=1;const T=new Int32Array(NN).fill(-1);T[c*N+c]=0;
  const NB=new Int32Array(NN*6);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const L=(j%2===0)?[[i-1,j],[i+1,j],[i-1,j-1],[i,j-1],[i-1,j+1],[i,j+1]]:[[i-1,j],[i+1,j],[i,j-1],[i+1,j-1],[i,j+1],[i+1,j+1]];L.forEach(([a,b],q)=>NB[(j*N+i)*6+q]=(a<0||b<0||a>=N||b>=N)?-1:b*N+a);}
  const rec=new Uint8Array(NN),u=new Float64Array(NN),v=new Float64Array(NN),ns=new Float64Array(NN);let step=0;
  for(;step<maxSteps;step++){rec.fill(0);for(let k=0;k<NN;k++)if(s[k]>=1){rec[k]=1;for(let q=0;q<6;q++){const z=NB[k*6+q];if(z>=0)rec[z]=1;}}
    for(let k=0;k<NN;k++){if(rec[k]){v[k]=s[k]+gamma;u[k]=0;}else{u[k]=s[k];v[k]=0;}}
    let edge=false;for(let k=0;k<NN;k++){let sum=0;for(let q=0;q<6;q++){const z=NB[k*6+q];sum+=z>=0?u[z]:beta;}ns[k]=u[k]+.5*(sum/6-u[k])+v[k];
      if(ns[k]>=1&&T[k]<0){T[k]=step;const i=k%N,j=(k/N)|0;if(Math.hypot(i-c,j-c)>c-6)edge=true;}}
    s.set(ns);if(edge)break;}
  return {T,N,c,step};
}
// temp = døgnets middeltemperatur (°C) på stedet, fra værdata (worker: weather.js dayMeanTemp)
export function snokrystall({navn='', place, lat, lon, date, temp, farge='grafitt', sprak='en', coords=true, size='50x70', f1:F1, f2:F2, rask=false}){   // rask: forhåndsvisningen, samme prikker som én strek i stedet for 7000 sirkler
  const grain=formVal('snokrystall','f1',F1), rot=formVal('snokrystall','f2',F2)*Math.PI/180, cr=Math.cos(rot), sr=Math.sin(rot);
  const [bg,ink]=NM_FARGER[farge]||NM_FARGER.grafitt, [Y,M,D]=ymd(date), {beta,gamma}=crystalParams(temp), R=reiter(beta,gamma);
  const sc=2.7, cx=375, cy=455, o=[];
  if(rask){ R.prikker??=(()=>{let d='';for(let k=0;k<R.N*R.N;k++) if(R.T[k]>=0){const i=k%R.N,j=(k/R.N)|0; d+=`M${((i-R.c+(j%2?.5:0))*sc).toFixed(1)} ${((j-R.c)*sc*.866).toFixed(1)}h0`;} return d;})();
    o.push(`<path d="${R.prikker}" transform="translate(${cx} ${cy}) rotate(${+(rot*180/Math.PI).toFixed(2)})" fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="${(2*sc*grain).toFixed(2)}"/>`); }
  else for(let k=0;k<R.N*R.N;k++) if(R.T[k]>=0){const i=k%R.N,j=(k/R.N)|0,dx=(i-R.c+(j%2?.5:0))*sc,dy=(j-R.c)*sc*.866;o.push(`<circle cx="${f1(cx+dx*cr-dy*sr)}" cy="${f1(cy+dx*sr+dy*cr)}" r="${(sc*grain).toFixed(2)}" fill="${ink}"/>`);}
  const l=lang(sprak)?sprak:'en', [a,b,c]=lines(navn,place,lat,lon,coords,`${dateIn(l,Y,M,D)} · ${minus(num(Math.round(temp*10)/10,l))} °C`);
  return wrap(size,bg,ink,o.join(''),a,b,c);
}
