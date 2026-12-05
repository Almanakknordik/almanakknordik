// Tegner plakatene som SVG (750x1050 enheter = 50x70 cm). Samme logikk som byserien.
import { PAPER, INK, RUST, CYAN, coord, footer, paperBox } from './brand.js';
import { formVal } from './formspec.js';
export { coord };
const wrap=(inner,size='50x70')=>{const [x,w]=paperBox(size); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} 1050" width="${w}" height="1050"><rect x="${x}" width="${w}" height="1050" fill="${PAPER}"/>${inner}</svg>`;};

// ---------- Regn og sol: én rute per dag ----------
// rain: mm per dag, sun: sekunder sol per dag (Open-Meteo daily)
export function regnOgSol({name, year, lat, lon, rain, sun, size='50x70'}){
  const C=17, n=rain.length, R=Math.ceil(n/C), cell=Math.min(600/C,(861-168-28)/R), W=cell*C, X0=(750-W)/2, Y0=182, H=R*cell; const o=[];
  o.push(`<rect x="${X0-14}" y="${Y0-14}" width="${(W+28).toFixed(1)}" height="${(H+28).toFixed(1)}" fill="${CYAN}"/>`);
  for(let i=0;i<n;i++){
    const c=i%C, r=Math.floor(i/C), x=X0+c*cell, y=Y0+r*cell, cx=x+cell/2, cy=y+cell/2;
    o.push(`<rect x="${x.toFixed(2)}" y="${(cy-.9).toFixed(2)}" width="${(cell+.05).toFixed(2)}" height="1.8" fill="${PAPER}"/>`);
    o.push(`<rect x="${(cx-.9).toFixed(2)}" y="${y.toFixed(2)}" width="1.8" height="${(cell+.05).toFixed(2)}" fill="${PAPER}"/>`);
    const h=(sun[i]||0)/3600, mm=rain[i]||0;
    if(h>0.2){const t=cell*(.10+.42*Math.min(1,h/16)); o.push(`<rect x="${x.toFixed(2)}" y="${(cy-t/2).toFixed(2)}" width="${(cell+.05).toFixed(2)}" height="${t.toFixed(2)}" fill="${PAPER}"/>`);}
    if(mm>=0.3){const w=cell*(.10+.45*Math.min(1,Math.sqrt(mm)/4.5)); o.push(`<rect x="${(cx-w/2).toFixed(2)}" y="${(y+cell*.08).toFixed(2)}" width="${w.toFixed(2)}" height="${(cell*.84).toFixed(2)}" fill="${PAPER}"/>`);}
  }
  o.push(footer(name, `${year} · ${coord(lat,lon)}`));
  return wrap(o.join(''),size);
}

// ---------- Solens buer: beregnet, trenger ingen værdata ----------
export function sunpos(ms, lat, lon){
  const d=new Date(ms), y0=Date.UTC(d.getUTCFullYear(),0,1), doy=Math.floor((ms-y0)/864e5)+1, hr=d.getUTCHours()+d.getUTCMinutes()/60;
  const g=2*Math.PI/365*(doy-1+(hr-12)/24);
  const eqt=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  const ha=((hr*60+eqt+4*lon)/4-180)*Math.PI/180, la=lat*Math.PI/180;
  const cz=Math.max(-1,Math.min(1,Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha)));
  const el=90-Math.acos(cz)*180/Math.PI;
  const az=(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(la)-Math.tan(dec)*Math.cos(la))*180/Math.PI+180+360)%360;
  return [az,el];
}
function track(year,m,d,lat,lon){const p=[];const base=Date.UTC(year,m,d);for(let k=0;k<1440;k+=3)p.push(sunpos(base+(k-lon*4)*6e4,lat,lon));return p;}
export function solensBuer({name, year, lat, lon, coords=true, size='50x70', f1:F1, f2:F2}){
  const every=Math.round(formVal('solensbuer','f1',F1)), lw=formVal('solensbuer','f2',F2);
  const tracks=[]; for(let k=0;k<Math.ceil(364/every);k++){const dt=new Date(Date.UTC(year,0,1+every*k)); tracks.push(track(year,dt.getUTCMonth(),dt.getUTCDate(),lat,lon));}
  const mt=track(year,5,21,lat,lon);
  const all=[...tracks.flat(),...mt].filter(p=>p[1]>0);
  const maxel=60, a0=0, a1=360;   // samme skala for alle steder
  const X0=75,X1=675,YB=861,YT=300, sx=a=>X0+(a-a0)/(a1-a0)*(X1-X0), sy=e=>YB-e/maxel*(YB-YT);
  const paths=t=>{const segs=[];let cur=[],prev=null;for(const [az,el] of t){if(el<=0||(prev!==null&&Math.abs(az-prev)>180)){if(cur.length>1)segs.push(cur);cur=[];}if(el>0)cur.push([sx(az),sy(el)]);prev=az;}if(cur.length>1)segs.push(cur);return segs.map(s=>'M'+s.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(' L'));};
  const o=[];
  for(const t of tracks)for(const p of paths(t))o.push(`<path d="${p}" fill="none" stroke="${INK}" stroke-width="${String(+(.8*lw).toFixed(3)).replace(/^0\./,".")}" stroke-opacity=".85"/>`);
  for(const p of paths(mt))o.push(`<path d="${p}" fill="none" stroke="${RUST}" stroke-width="${+(1.5*lw).toFixed(3)}"/>`);
  o.push(`<line x1="${X0}" y1="${YB}" x2="${X1}" y2="${YB}" stroke="${INK}" stroke-width=".8"/>`);
  for(const a of [0,90,180,270,360]){const x=sx(a).toFixed(1);o.push(`<line x1="${x}" y1="${YB}" x2="${x}" y2="${YB+6}" stroke="${INK}" stroke-width=".8"/>`);}
  o.push(footer(name, coords?`${year} · ${coord(lat,lon)}`:String(year)));
  return wrap(o.join(''),size);
}
