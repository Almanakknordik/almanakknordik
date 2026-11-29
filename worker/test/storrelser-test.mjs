// Tegner alle plakattypene i 70×100 og sjekker at arket har riktig form (7:10). PNG-er i test/ut/
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { regnOgSol, solensBuer } from '../src/render.js';
import { fullmaaner } from '../src/fullmaaner.js';
import { natten } from '../src/natten.js';
import { dagen } from '../src/dagen.js';
import { vindblomst } from '../src/vindblomst.js';
import { SIZES } from '../src/brand.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const rng=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
const rain=Array.from({length:365},()=>rng()<.5?0:rng()*15), sun=Array.from({length:365},(_,i)=>Math.max(0,(6+8*Math.sin((i-80)/365*2*Math.PI))*3600*rng()));
const H=Array.from({length:36},()=>Array.from({length:7},()=>Math.floor(rng()*40)));
const P={name:'Stockholm',lat:59.33,lon:18.07};
const RATIO={'30x40':.75,'50x70':5/7,'70x100':.7};
let bad=0;
for(const size of SIZES){
  const svgs={
    regnogsol: regnOgSol({...P,year:2025,rain,sun,size}),
    solensbuer: solensBuer({...P,year:2027,size}),
    fullmaaner: fullmaaner({...P,year:2027,tz:'Europe/Stockholm',size}),
    natten: natten({navn:'Ida',place:P.name,lat:P.lat,lon:P.lon,date:'2020-05-17',hour:3,weather:null,sprak:'sv',size,tz:'Europe/Stockholm'}),
    dagen: dagen({anledning:'bryllup',navn:'Ida & Jon',place:P.name,lat:P.lat,lon:P.lon,date:'2024-06-15',hour:14,minute:0,tz:'Europe/Stockholm',sprak:'sv',size}),
    vindblomst: vindblomst({version:'year',style:'1',size,...P,year:2025,H}),
  };
  for(const [k,svg] of Object.entries(svgs)){
    const [, , w, h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    if(Math.abs(w/h-RATIO[size])>.002){ console.log('FEIL form',k,size,w/h); bad++; }
    if(size==='70x100') writeFileSync(new URL(`./ut/${k}-70x100.png`,import.meta.url), new Resvg(svg,{fitTo:{mode:'width',value:700},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng());
  }
}
console.log(bad?`${bad} feil`:'ok'); process.exit(bad?1:0);
