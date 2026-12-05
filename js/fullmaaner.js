// «Fullmåner»: årets fullmåner der de står på himmelen ved midnatt (lokal tid) på ett sted.
// JS-utgave av nye-design/kilde/fullmaaner.py, slik at nettsiden og trykkfilen tegner likt.
// Fylt sirkel = over horisonten, åpen ring = under. Felles skala for alle steder (−20° til 65°).
// Fullmånedato: natten med midnatt nærmest fullmånen, i stedets tidssone (regelen fra 28.11.2026).
import { moonState, moonAlt } from './moon.js';
import { coord, footer, RUST, RUST_DARK, paperBox } from './brand.js';
import { tzOffsetMin } from './dagen.js';
import { formVal } from './formspec.js';

export const SCHEMES = {
  grafitt:   ['#ebe5d6','#33332f',RUST],
  natt:      ['#16233a','#d9c79c','#d4a95a'],
  cyanotypi: ['#24426b','#ebe5d6','#ebe5d6'],
  kull:      ['#1f1f1d','#e6e0d2',RUST_DARK],
};
const LO=-20, HI=65;

// Fullmånenes øyeblikk (UTC ms) rundt et år: der elongasjonen passerer 180°.
function fullInstants(year){
  const out=[], f=ms=>moonState(ms).elong-180;
  let a=Date.UTC(year-1,11,1), fa=f(a);
  for(let b=a+864e5; b<Date.UTC(year+1,1,1); b+=864e5){
    const fb=f(b);
    if(fa<0&&fb>=0&&fb-fa<90){ let lo=a, hi=b; for(let i=0;i<30;i++){const m=(lo+hi)/2; if(f(m)<0) lo=m; else hi=m;} out.push((lo+hi)/2); }
    a=b; fa=fb;
  }
  return out;
}
// For hver fullmåne i året: kveldens dato og månens høyde ved midnatt etterpå (grader).
export function fullMoons(year, lat, lon, tz='Europe/Oslo'){
  const res=[];
  for(const t of fullInstants(year)){
    const local=t+tzOffsetMin(t,tz)*6e4, M=Math.round(local/864e5)*864e5;   // nærmeste lokale midnatt
    const ev=new Date(M-864e5); if(ev.getUTCFullYear()!==year) continue;
    const mid=M-tzOffsetMin(M,tz)*6e4;
    res.push({date:ev.toISOString().slice(0,10), alt:moonAlt(mid,lat,lon)});
  }
  return res;
}

export function fullmaaner({name, year, lat, lon, tz='Europe/Oslo', farge='grafitt', coords=true, size='50x70', f1:F1, f2:F2}){
  const mr=formVal('fullmaaner','f1',F1), lw=formVal('fullmaaner','f2',F2);
  const [bg,ink,acc]=SCHEMES[farge]||SCHEMES.grafitt, a=fullMoons(year,lat,lon,tz);
  const [vx,vw]=paperBox(size);
  const x0=110,x1=640,yt=170,yb=860, Y=v=>yt+(HI-Math.max(LO,Math.min(HI,v)))/(HI-LO)*(yb-yt), yh=Y(0);
  const o=[`<rect x="${vx}" width="${vw}" height="1050" fill="${bg}"/>`,`<line x1="75" y1="${yh.toFixed(1)}" x2="675" y2="${yh.toFixed(1)}" stroke="${ink}" stroke-width=".8"/>`];
  a.forEach(({alt},k)=>{const x=(x0+k*(x1-x0)/(a.length-1)).toFixed(1), y=Y(alt).toFixed(1);
    o.push(`<line x1="${x}" y1="${yh.toFixed(1)}" x2="${x}" y2="${y}" stroke="${ink}" stroke-width="${String(+(.5*lw).toFixed(3)).replace(/^0\./,".")}" stroke-opacity=".8"/>`);
    o.push(alt>=0?`<circle cx="${x}" cy="${y}" r="${mr}" fill="${acc}"/>`:`<circle cx="${x}" cy="${y}" r="${+(mr-.6).toFixed(2)}" fill="none" stroke="${acc}" stroke-width="1.2"/>`);});
  o.push(footer(name, coords?`${year} · ${coord(lat,lon)}`:String(year), null, ink));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050">${o.join('')}</svg>`;
}
