// Sjekker at trykkfilen tegnet i bånd (src/trykkpng.js) er lik plakaten tegnet i ett stykke: npm run test:trykkpng
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { trykkPng } from '../src/trykkpng.js';
import { fullmaaner } from '../src/fullmaaner.js';
import { solensBuer } from '../src/render.js';
import { withCredit } from '../src/brand.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const font={fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'};
const W=Number(process.argv[2]||2400);
const saker={
  fullmaaner: withCredit(fullmaaner({name:'Oslo',year:2027,lat:59.91,lon:10.75,tz:'Europe/Oslo',size:'50x70'}),{size:'50x70',caption:'The twelve full moons of 2027 over Oslo'}),
  solensbuer: solensBuer({name:'Tromsø',year:2027,lat:69.65,lon:18.96,size:'30x40'}),
};
let feil=0;
for(const [navn,svg] of Object.entries(saker)){
  const hel=new Resvg(svg,{fitTo:{mode:'width',value:W},font}).render(), p=hel.pixels;
  const {png,width,height}=await trykkPng(Resvg,svg,W,{font});
  if(width!==hel.width||height!==hel.height){ console.log(navn,'feil størrelse',width,height,hel.width,hel.height); feil++; continue; }
  // les IDAT tilbake
  let o=8, idat=[]; while(o<png.length){ const n=new DataView(png.buffer,png.byteOffset+o).getUint32(0), t=String.fromCharCode(...png.slice(o+4,o+8)); if(t==='IDAT') idat.push(png.slice(o+8,o+8+n)); o+=12+n; }
  const raw=inflateSync(Buffer.concat(idat)), rad=1+width*3; let maks=0, ulike=0;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){ const i=(y*width+x)*4, j=y*rad+1+x*3, k=255-p[i+3];
    for(let c=0;c<3;c++){ const d=Math.abs(raw[j+c]-(p[i+c]+k)); if(d>maks) maks=d; if(d>2) ulike++; } }
  const ok=ulike<=width*3;   // tåler kantutjevning langs noen få rader i båndskjøtene
  if(!ok) feil++;
  console.log(navn, `${width}×${height}`, `${(png.length/1e6).toFixed(1)} MB`, `største avvik ${maks}, verdier med avvik >2: ${ulike}`, ok?'OK':'FEIL');
}
process.exit(feil?1:0);
