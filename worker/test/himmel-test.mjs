// Tegner Natten, Solens buer og Fullmåner med de nye valgene (uten koordinater, 30x40) lokalt: test/ut/himmel-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { natten } from '../src/natten.js';
import { solensBuer } from '../src/render.js';
import { fullmaaner, fullMoons } from '../src/fullmaaner.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const png=svg=>new Resvg(svg,{fitTo:{mode:'width',value:1000},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const out=(n,svg)=>writeFileSync(new URL(`./ut/himmel-${n}.png`,import.meta.url),png(svg));
const wx={temp:-3.2,cloud:10,rain:0,snow:0,wind:3,utcOffset:3600};
out('natten-oslo', natten({navn:'Ella',place:'Oslo',lat:59.91,lon:10.75,date:'2021-02-14',hour:3,weather:wx,sprak:'no'}));
out('natten-uten-koord-30x40', natten({place:'Bergen',lat:60.39,lon:5.32,date:'2021-02-14',weather:wx,coords:false,size:'30x40'}));
out('solensbuer-stockholm-30x40', solensBuer({name:'Stockholm',year:2027,lat:59.33,lon:18.07,size:'30x40'}));
out('fullmaaner-oslo', fullmaaner({name:'Oslo',year:2027,lat:59.91,lon:10.75}));
out('fullmaaner-tromso-natt', fullmaaner({name:'Tromsø',year:2027,lat:69.65,lon:18.96,farge:'natt',coords:false}));
console.log(fullMoons(2027,59.91,10.75).map(f=>f.date+' '+f.alt.toFixed(0)).join(', '));
