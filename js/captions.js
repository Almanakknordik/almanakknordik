// Forklaringslinje (30.11.2026): én kort linje på engelsk nederst i kanten, i dempet farge, som sier hva plakaten viser.
// På som standard; kunden kan skjule den. Kreditering som lisensen krever (f.eks. Kartverket på tidevann) står alltid, se withCredit.
// Samme fil brukes i nettleseren (js/captions.js), så forhåndsvisningen viser nøyaktig samme tekst som trykket.
import { MONTHS } from './brand.js';
const day=d=>{const [y,m,dd]=String(d).split('-').map(Number);return `${dd} ${MONTHS[m-1]} ${y}`;};
export function caption(pattern, o){
  const p=o.place||'', y=o.year, d=o.date;
  switch(pattern){
    case 'fullmaaner':  return `Every full moon of ${y} and how high it stands over ${p} at midnight`;
    case 'solensbuer':  return `The sun's path across the sky over ${p}, one arc for every week of ${y}`;
    case 'vindblomst':  return o.version==='day' ? `Where the wind blew from in ${p}, hour by hour on ${day(d)}` : `Where the wind blew from in ${p}, hour by hour through ${y}`;
    case 'dagen':       return `The paths of the sun and the moon (dotted) across the sky over ${p} on ${day(d)}`;
    case 'natten':      return `The moon over ${p} on the night of ${day(d)}, the nights around it, and the weather that hour`;
    case 'regnogsol':   return `Rain and sunshine in ${p}, day by day through ${y}`;
    case 'solspiral':   return `Every day of ${String(d).slice(0,4)} as a seed at the golden angle, sized by its daylight in ${p}`;
    case 'lyskart':     return `How high the sun stands over ${p} at every hour of ${String(d).slice(0,4)}, one line for every five degrees`;
    case 'tidevann':    return `The tide in ${p} for the four weeks around ${day(d)}, from low to high water`;
    case 'lysbaner':    return `Computed from the sun and the moon for your place: every band is a day, a night or a full moon`;
    case 'bolger':      return `Two wave fields, one for each of you; your birth dates set the waves, and the pattern exists only where they meet`;
    case 'halo':        return `If ice crystals had filled the air: halo geometry from refraction in hexagonal ice, placed for the real ${o.kilde==='maane'?'moon':'sun'}`;
    case 'naturfarger': return o.motiv==='nordlys' ? `Geomagnetic activity: Kp index, GFZ Potsdam (CC BY 4.0); a simplified aurora oval, clouds not included` : o.motiv==='bjork' ? `The birch of ${p}, modelled day by day from the temperature and precipitation of each year` : `Colours computed from sunlight and moonlight passing through a clear sky over ${p} (air, haze and ozone)`;
    case 'snokrystall': return `A snow crystal grown from the mean temperature in ${p} on ${day(d)}${o.temp!=null?` (${o.temp<0?'−':''}${Math.abs(o.temp).toFixed(1)} °C)`:''}`;
  }
  return '';
}
