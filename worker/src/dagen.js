// Gaveserien «Dagen vi …»: solens og månens vei over himmelen ett bestemt døgn på ett bestemt sted.
// Samme formspråk som «Fullmåner»: tynn horisontlinje, rust sol, åpen ring når solen er under horisonten.
// Alt er beregnet (ingen værdata), så alle datoer fungerer, også et bryllup som ikke har skjedd ennå.
import { moonState, moonSvg, moonAlt } from './moon.js';
import { sunpos } from './render.js';
import { coord, footer, dateIn, lang, RUST, paperBox } from './brand.js';
import { formVal } from './formspec.js';

export const ANLEDNINGER = {           // tittel og standard klokkeslett når kunden ikke oppgir et
  bryllup: { tittel: 'Our wedding day',  time: 14 },   // «Dagen vi giftet oss»
  mottes:  { tittel: 'The day we met',   time: 20 },   // «Dagen vi møttes»
  hjem:    { tittel: 'Our first home',   time: 12 },   // «Vårt første hjem»
  egen:    { tittel: '',                    time: 12 },   // kunden skriver egen tittel, f.eks. «Dagen du kom»
};
export const FARGER = {               // samme paletter som Fullmåner
  grafitt: { bg:'#ebe5d6', ink:'#33332f', acc:RUST },
  natt:    { bg:'#16233a', ink:'#d9c79c', acc:'#d4a95a' },
};

// Minutter lokal tid ligger foran UTC i tidssonen tz på tidspunktet ms (tar hensyn til sommertid).
const TZF=new Map();   // å lage en DateTimeFormat er tregt på mobil, så én per tidssone gjenbrukes (31.12.2026)
const tzf=tz=>{let f=TZF.get(tz); if(!f) TZF.set(tz,f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})); return f;};
export function tzOffsetMin(ms, tz='Europe/Oslo'){
  const p=tzf(tz).formatToParts(ms);
  const g=t=>Number(p.find(x=>x.type===t).value);
  return Math.round((Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-ms)/6e4);
}

// Felles skala for alle steder og datoer, så formen forteller om årstid og breddegrad.
// Under horisonten er skalaen halvert, slik at det meste av plakaten er himmel.
const X0=75, X1=675, YH=640, K=470/65, HI=65, LO=-65;
const X=f=>X0+f*(X1-X0);
const Y=v=>{ v=Math.max(LO,Math.min(HI,v)); return v>=0 ? YH-v*K : YH-v*K*0.5; };

export function dagen({anledning='bryllup', tittel='', navn='', place, lat, lon, date, hour=null, minute=0, tz='Europe/Oslo', farge='grafitt', sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  const sr=formVal('dagen','f1',F1), lw=formVal('dagen','f2',F2);
  const a=ANLEDNINGER[anledning]||ANLEDNINGER.bryllup, c=FARGER[farge]||FARGER.grafitt;
  const title=(anledning==='egen'&&tittel)?tittel:(lang(sprak).occ[anledning]||a.tittel);
  const [Yr,Mo,Dy]=date.split('-').map(Number);
  const noon=Date.UTC(Yr,Mo-1,Dy,12);
  const t0=Date.UTC(Yr,Mo-1,Dy)-tzOffsetMin(noon,tz)*6e4;          // lokal midnatt i UTC
  const h=hour==null?a.time:hour, tm=t0+(h*60+(minute||0))*6e4;
  const N=288, sun=[], moon=[];
  for(let i=0;i<=N;i++){ const ms=t0+i*864e5/N; sun.push([X(i/N),Y(sunpos(ms,lat,lon)[1])]); moon.push([X(i/N),Y(moonAlt(ms,lat,lon))]); }
  const path=pts=>'M'+pts.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  const [vx,vw]=paperBox(size);
  const o=[`<rect x="${vx}" width="${vw}" height="1050" fill="${c.bg}"/>`,
    `<defs><clipPath id="opp"><rect x="${vx}" y="0" width="${vw}" height="${YH}"/></clipPath><clipPath id="ned"><rect x="${vx}" y="${YH}" width="${vw}" height="${1050-YH}"/></clipPath></defs>`];
  // månens vei: prikket. Solens vei: heltrukket. Begge svake under horisonten.
  for(const [clip,op] of [['opp',1],['ned',.28]]){
    o.push(`<g clip-path="url(#${clip})" opacity="${op}">`+
      `<path d="${path(moon)}" fill="none" stroke="${c.ink}" stroke-width="${+(1.5*lw).toFixed(3)}" stroke-dasharray="0.1 6" stroke-linecap="round"/>`+
      `<path d="${path(sun)}" fill="none" stroke="${c.ink}" stroke-width="${+(1*lw).toFixed(3)}"/></g>`);
  }
  o.push(`<line x1="${X0}" y1="${YH}" x2="${X1}" y2="${YH}" stroke="${c.ink}" stroke-width=".8"/>`);
  for(let k=0;k<=8;k++){ const x=X(k/8), l=k%4===0?7:4; o.push(`<line x1="${x}" y1="${YH}" x2="${x}" y2="${YH+l}" stroke="${c.ink}" stroke-width=".6"/>`); }
  // øyeblikket: månen og solen akkurat da
  const fx=X((tm-t0)/864e5), sa=sunpos(tm,lat,lon)[1], ma=moonAlt(tm,lat,lon), sy=Y(sa), my=Y(ma);
  o.push(`<g opacity="${ma>=0?1:.35}">${moonSvg(fx,my,10,moonState(tm).elong,{lit:c.ink,dark:c.bg,stroke:c.ink})}</g>`);
  o.push(`<line x1="${fx}" y1="${YH}" x2="${fx}" y2="${sy.toFixed(1)}" stroke="${c.ink}" stroke-width=".5" stroke-opacity=".8"/>`);
  o.push(sa>=0 ? `<circle cx="${fx}" cy="${sy.toFixed(1)}" r="${sr}" fill="${c.acc}"/>`
               : `<circle cx="${fx}" cy="${sy.toFixed(1)}" r="${+(sr-.6).toFixed(2)}" fill="${c.bg}" stroke="${c.acc}" stroke-width="1.2"/>`);
  // tekst etter merkevareguiden: navn (eller tittel), dato, sted og koordinater
  const dato=dateIn(sprak,Yr,Mo,Dy), sted=coords?`${place} · ${coord(lat,lon)}`:place;
  o.push(navn ? footer(navn, `${title} · ${dato}`, sted, c.ink)
              : footer(title, dato, sted, c.ink));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050">${o.join('')}</svg>`;
}
