// Tester «Natten du ble født» lokalt med oppdiktet vær (ekte vær hentes fra Open-Meteo i workeren)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { natten } from '../src/natten.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const opt={fitTo:{mode:'width',value:1500},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const cases=[
 ['natten_oslo',{navn:'Emma',place:'Oslo',lat:59.91,lon:10.75,date:'2019-03-14',hour:3,weather:{temp:-3.2,cloud:20,rain:0,snow:0,wind:1.1,utcOffset:3600}}],
 ['natten_tromso',{navn:'',place:'Tromsø',lat:69.65,lon:18.96,date:'2021-12-19',hour:null,weather:{temp:-8.4,cloud:90,rain:0.3,snow:0.4,wind:7.2,utcOffset:3600}}],
 ['natten_bergen',{navn:'Ola og Kari',place:'Bergen',lat:60.39,lon:5.32,date:'2024-06-21',hour:23,weather:{temp:12.1,cloud:60,rain:2.5,snow:0,wind:4,utcOffset:7200}}],
];
for(const [n,a] of cases) writeFileSync(new URL(`./ut/${n}.png`,import.meta.url), new Resvg(natten(a),opt).render().asPng());
console.log('ok');
