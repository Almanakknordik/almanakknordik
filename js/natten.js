// «Natten du ble født» (The night you were born): månen og været én bestemt natt på ett sted.
// Etter merkevareguiden: ingen tittel på forsiden, bare navn/sted, dato og koordinater, og været som ekstra linje.
import { moonState, moonSvg } from './moon.js';
import { PAPER, INK, RUST, coord, footer, lang, dateIn, paperBox } from './brand.js';
import { formVal } from './formspec.js';
const DARK='#22303a', LIT='#f3eee2';
const num=v=>v.toFixed(1).replace('-','−');
export function skyWord(w,l='en'){ const S=lang(l).sky; if(w.snow>0.05) return S[6]; if(w.rain>0.1) return w.rain>2?S[5]:S[4];
  if(w.cloud==null) return '';   // ERA5 cloud cover is missing in the open data for 2022
  return S[w.cloud<15?0:w.cloud<40?1:w.cloud<75?2:3]; }
export function windWord(ms,l='en'){ return lang(l).wind[ms<1.6?0:ms<5.5?1:ms<10.8?2:ms<17.2?3:4]; }
export function natten({navn='', place, lat, lon, date, hour=null, weather, sprak='en', coords=true, size='50x70', f1:F1, f2:F2}){
  const mr=formVal('natten','f1',F1), nk=Math.round(formVal('natten','f2',F2));
  const [Y,M,D]=date.split('-').map(Number), off=(weather?.utcOffset)||0;
  const ms=Date.UTC(Y,M-1,D,hour==null?23:hour,0)-off*1e3, s=moonState(ms);
  const [vx,vw]=paperBox(size);
  const o=[`<rect x="${vx}" width="${vw}" height="1050" fill="${PAPER}"/>`];
  // datafelt 16–82 % av høyden: stor måne og syklusen rundt (14 netter før og etter, natten i rust)
  o.push(`<circle cx="375" cy="460" r="${mr+12}" fill="none" stroke="${INK}" stroke-width=".6" opacity=".35"/>`);
  o.push(moonSvg(375,460,mr,s.elong,{lit:LIT,dark:DARK}));
  for(let k=-nk;k<=nk;k++){ const e=moonState(ms+k*864e5).elong, cx=375+k*21.5, cy=800;
    o.push(moonSvg(cx,cy,7.5,e,{lit:LIT,dark:DARK}));
    if(k===0) o.push(`<circle cx="${cx}" cy="${cy}" r="10.5" fill="none" stroke="${RUST}" stroke-width="1.4"/>`); }
  const when=dateIn(sprak,Y,M,D)+(hour==null?'':` · ${String(hour).padStart(2,'0')}:00`);
  const wx=weather&&weather.temp!=null?[`${num(weather.temp)} °C`, skyWord(weather,sprak), windWord(weather.wind,sprak)].filter(Boolean).join(' · '):null;
  const C=coords?coord(lat,lon):'', j=(...p)=>p.filter(Boolean).join(' · ');
  o.push(navn ? footer(navn, `${when} · ${place}`, j(C,wx)||null)
              : footer(place, j(when,C), wx));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050">${o.join('')}</svg>`;
}
