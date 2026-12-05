// Tegner «Lanes of Light» (lysbaner) i alle motiver, uttrykk og farger med resvg, som ordre-workeren: test/ut/lysbaner-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { lysbaner } from '../src/lysbaner.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const W=Number(process.argv[2]||750), opt={fitTo:{mode:'width',value:W},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const base={place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',sprak:'en',coords:true,size:'50x70'};
const M={moons:{navn:'Nora',born:'2019-03-14',until:2026}, two:{navn:'Ida & Jonas',place:'Bergen',lat:60.39,lon:5.32,date:'2027-06-12',place2:{name:'Copenhagen',lat:55.68,lon:12.57,tz:'Europe/Copenhagen'}},
  disc:{place:'Copenhagen',lat:55.68,lon:12.57,tz:'Europe/Copenhagen',year:2027}, field:{year:2027}};
for(const [motiv,a] of Object.entries(M)) for(const uttrykk of ['natt','papir']) for(const farge of ['fjord','entone']){
  const t=Date.now(), svg=await lysbaner({...base,...a,motiv,uttrykk,farge}), t1=Date.now();
  writeFileSync(new URL(`./ut/lysbaner-${motiv}-${uttrykk}-${farge}.png`,import.meta.url), new Resvg(svg,opt).render().asPng());
  console.log(motiv,uttrykk,farge,`svg ${t1-t} ms, png ${Date.now()-t1} ms, ${(svg.length/1024).toFixed(0)} kB`);
}
