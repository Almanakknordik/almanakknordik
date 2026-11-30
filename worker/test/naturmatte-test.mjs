// Tegner de fire personlige naturmatematikk-plakatene i alle størrelser og sjekker form, tekst og regnetid. PNG-er i test/ut/
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { solspiral, lyskart, tidevann, snokrystall, dayLength, nearestHarbour } from '../src/naturmatte.js';
import { sunpos } from '../src/render.js';
import { SIZES } from '../src/brand.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const RATIO={'30x40':.75,'50x70':5/7,'70x100':.7}; let bad=0; const ok=(c,msg)=>{if(!c){console.log('FEIL',msg);bad++;}};
// Dagslengde mot kjente verdier (timeanddate): Oslo 21.6.2027 18 t 50 min, Oslo 21.12 6 t 0 min, Tromsø 21.12 = 0
const dl=(la,lo,d,tz)=>{const [y,m,dd]=d.split('-').map(Number);return dayLength(la,lo,y,m,dd,tz);};
ok(Math.abs(dl(59.91,10.75,'2027-06-21','Europe/Oslo')-(18+50/60))<0.1,'Oslo midsommer '+dl(59.91,10.75,'2027-06-21','Europe/Oslo'));
ok(Math.abs(dl(59.91,10.75,'2027-12-21','Europe/Oslo')-6)<0.1,'Oslo midtvinter '+dl(59.91,10.75,'2027-12-21','Europe/Oslo'));
ok(dl(69.65,18.96,'2027-12-21','Europe/Oslo')===0,'Tromsø mørketid');
ok(nearestHarbour(59.91,10.75)?.name==='Oslo','havn Oslo'); ok(nearestHarbour(52.52,13.4)===null,'Berlin har ingen havn');
const cases={
  solspiral: s=>solspiral({navn:'Nora',place:'Oslo',lat:59.91,lon:10.75,date:'2019-05-14',sprak:'en',size:s}),
  lyskart: s=>lyskart({navn:'Elsa',place:'Stockholm',lat:59.33,lon:18.07,date:'2021-02-03',hour:7,minute:42,tz:'Europe/Stockholm',sprak:'sv',size:s}),
  tidevann: s=>tidevann({navn:'Ida & Jonas',place:'Bergen',lat:60.39,lon:5.32,date:'2027-08-21',sprak:'no',size:s}),
  snokrystall: s=>snokrystall({navn:'Leon',place:'Oslo',lat:59.91,lon:10.75,date:'2025-01-04',temp:-15.8,farge:'mose',sprak:'en',size:s}),
};
for(const [k,f] of Object.entries(cases)) for(const size of SIZES){
  const t0=performance.now(), svg=f(size), ms=performance.now()-t0;
  const [, , w, h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  ok(Math.abs(w/h-RATIO[size])<.002,`form ${k} ${size}`); ok(ms<5000,`${k} for treg: ${ms.toFixed(0)} ms`);
  if(size==='50x70'){ writeFileSync(new URL(`./ut/${k}-50x70.png`,import.meta.url), new Resvg(svg,{fitTo:{mode:'width',value:900},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng());
    console.log(k, `${ms.toFixed(0)} ms`, (svg.match(/<text[^>]*>([^<]*)<\/text>/g)||[]).map(t=>t.replace(/<[^>]+>/g,'')).join(' | ')); }
}
ok(/SPRINGFLO/.test(cases.tidevann('50x70')),'springflo 21.8.2027 Bergen');
console.log(bad?`${bad} feil`:'ok'); process.exit(bad?1:0);
