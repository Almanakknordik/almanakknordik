// Tegner «Colours of Your Sky» (naturfarger) i alle motiver med resvg, som ordre-workeren: test/ut/nf-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { naturfarger, MOTIVER, bjorkData, nordlysData } from '../src/naturfarger.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const W=Number(process.argv[2]||500), opt={fitTo:{mode:'width',value:W},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const hent=async(slug,y)=>{ const b=readFileSync(new URL(`../../data/vaer/${slug}/${y}.bin`,import.meta.url)); return new Int16Array(b.buffer,b.byteOffset,b.length/2); };
const C={
  maane:{navn:'Elsa & Mats',place:'Stockholm',lat:59.33,lon:18.07,tz:'Europe/Stockholm',date:'2025-10-06'},
  himmel:{navn:'Nora',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',date:'2024-05-10',time:'22:41'},
  dogn:{navn:'Ida & Jonas',place:'Copenhagen',lat:55.68,lon:12.57,tz:'Europe/Copenhagen',date:'2025-06-21'},
  kvelder:{navn:'Leon',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',date:'2024-03-14'},
  nordlys:{navn:'Nora',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',date:'2024-05-10',kp:await nordlysData(2024,async y=>readFileSync(new URL(`../../data/kp/${y}.txt`,import.meta.url),'utf8'))},
  bjork:{navn:'Sofie',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',date:'1990-04-02',aar:await bjorkData('oslo',1990,2025,hent)}};
for(const motiv of MOTIVER) for(const uttrykk of ['natt','papir']){
  const t=Date.now(), svg=naturfarger({...C[motiv],motiv,uttrykk,sprak:'en',coords:true,size:'50x70'}), t1=Date.now();
  writeFileSync(new URL(`./ut/nf-${motiv}-${uttrykk}.png`,import.meta.url), new Resvg(svg,opt).render().asPng());
  console.log(motiv,uttrykk,`svg ${t1-t} ms, png ${Date.now()-t1} ms, ${(svg.length/1024).toFixed(0)} kB`);
}
