// Tester tegningen lokalt uten Stripe/Gelato: lager to PNG-er i test/ut/
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { regnOgSol, solensBuer } from '../src/render.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const opt={fitTo:{mode:'width',value:1500},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const rng=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
const rain=Array.from({length:365},()=>rng()<.5?0:rng()*15), sun=Array.from({length:365},(_,i)=>Math.max(0,(6+8*Math.sin((i-80)/365*2*Math.PI))*3600*rng()));
writeFileSync(new URL('./ut/regnogsol.png',import.meta.url), new Resvg(regnOgSol({name:'Testby',year:2025,lat:59.3,lon:10.7,rain,sun}),opt).render().asPng());
writeFileSync(new URL('./ut/solensbuer.png',import.meta.url), new Resvg(solensBuer({name:'Tromsø',year:2027,lat:69.65,lon:18.96}),opt).render().asPng());
console.log('ok');
