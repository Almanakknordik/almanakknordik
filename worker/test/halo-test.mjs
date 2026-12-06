// Tegner «Your Halo» med resvg, som ordre-workeren: test/ut/halo-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { halo, haloInfo } from '../src/halo.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const W=Number(process.argv[2]||500), opt={fitTo:{mode:'width',value:W},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const B={navn:'Astrid',place:'Berlin',lat:52.52,lon:13.4,tz:'Europe/Berlin',date:'2025-03-03',time:'09:40',sprak:'en',coords:true,size:'50x70'};
const cases=[['papir','spekter',27],['papir','fjord',27],['papir','entone',27],['natt','spekter',27],['natt','fjord',27],['natt','entone',27],
  ['papir','spekter',0],['papir','spekter',50],['papir','spekter',75],['papir','spekter',100]];
for(const [uttrykk,farge,f1] of cases){
  const t=Date.now(), svg=halo({...B,uttrykk,farge,f1}), t1=Date.now();
  writeFileSync(new URL(`./ut/halo-${uttrykk}-${farge}-z${f1}.png`,import.meta.url), new Resvg(svg,opt).render().asPng());
  console.log(uttrykk,farge,f1,`svg ${t1-t} ms, png ${Date.now()-t1} ms, ${(svg.length/1024).toFixed(0)} kB`);
}
const M={navn:'Elsa & Mats',place:'Stockholm',lat:59.33,lon:18.07,tz:'Europe/Stockholm',date:'2025-10-07',time:'00:30',kilde:'maane',uttrykk:'natt',farge:'spekter'};
console.log('moon',haloInfo(M)); writeFileSync(new URL('./ut/halo-maane.png',import.meta.url), new Resvg(halo(M),opt).render().asPng());
for(const t of ['12:00','16:00']) writeFileSync(new URL(`./ut/halo-berlin-${t.slice(0,2)}.png`,import.meta.url), new Resvg(halo({...B,time:t}),opt).render().asPng());
console.log('berlin 09:40',haloInfo(B));
