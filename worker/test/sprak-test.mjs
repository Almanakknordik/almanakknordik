// Samme plakat på fire språk (norsk, svensk, dansk, engelsk)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { natten } from '../src/natten.js';
import { dagen } from '../src/dagen.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const opt={fitTo:{mode:'width',value:1500},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const w={temp:-3.2,cloud:20,rain:0,snow:0,wind:1.1,utcOffset:3600};
for(const s of ['no','sv','da','en']){
  writeFileSync(new URL(`./ut/sprak_natten_${s}.png`,import.meta.url), new Resvg(natten({navn:'Emma',place:'Oslo',lat:59.91,lon:10.75,date:'2019-03-14',hour:3,weather:w,sprak:s}),opt).render().asPng());
  writeFileSync(new URL(`./ut/sprak_dagen_${s}.png`,import.meta.url), new Resvg(dagen({anledning:'bryllup',navn:'Kari & Ola',place:'Larkollen',lat:59.32,lon:10.67,date:'2025-06-14',hour:14,sprak:s}),opt).render().asPng());
}
console.log('ok');
