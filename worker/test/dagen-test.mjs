// Tegner eksempler på gaveserien «Dagen vi …» lokalt (ingen nett, ingen Stripe/Gelato)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { dagen } from '../src/dagen.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const opt={fitTo:{mode:'width',value:1500},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
const out=new URL(process.argv[2]?`file://${process.argv[2]}/`:'./ut/',import.meta.url); mkdirSync(out,{recursive:true});
export const CASES=[
 ['dagen_bryllup_larkollen',{anledning:'bryllup',navn:'Kari & Ola',place:'Larkollen',lat:59.32,lon:10.67,date:'2025-06-14',hour:14}],
 ['dagen_bryllup_tromso_midnattssol',{anledning:'bryllup',navn:'Ingrid & Mats',place:'Tromsø',lat:69.65,lon:18.96,date:'2024-06-22',hour:23,minute:30}],
 ['dagen_mottes_bergen',{anledning:'mottes',navn:'Sara & Jonas',place:'Bergen',lat:60.39,lon:5.32,date:'2019-11-09',hour:21}],
 ['dagen_hjem_trondheim',{anledning:'hjem',navn:'Nora & Emil',place:'Trondheim',lat:63.43,lon:10.39,date:'2023-03-01'}],
 ['dagen_bryllup_oslo_natt',{anledning:'bryllup',navn:'Anne & Lars',place:'Oslo',lat:59.91,lon:10.75,date:'2027-08-21',hour:15,farge:'natt'}],
 ['dagen_egen_alta',{anledning:'egen',tittel:'Dagen du kom hjem',navn:'Lille Aksel',place:'Alta',lat:69.97,lon:23.27,date:'2022-12-21',hour:11}],
];
for(const [n,a] of CASES) writeFileSync(new URL(`${n}.png`,out), new Resvg(dagen(a),opt).render().asPng());
console.log('ok', CASES.length);
