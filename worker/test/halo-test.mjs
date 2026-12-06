// Tegner «Your Halo» i alle motiver, uttrykk og farger med resvg, som ordre-workeren: test/ut/halo-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { halo, MOTIVER } from '../src/halo.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const W=Number(process.argv[2]||500), opt={fitTo:{mode:'width',value:W},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const B={place:'Copenhagen',lat:55.68,lon:12.57,tz:'Europe/Copenhagen',date:'2025-06-21',time:'10:00',time2:'15:30',time3:'19:45',merker:'The ceremony, The toast, The first dance',
  date2:'1991-09-02',place2:{name:'Berlin',lat:52.52,lon:13.4,tz:'Europe/Berlin'},sprak:'en',coords:true,size:'50x70'};
const navn={en:'Astrid',tre:'Ida & Jonas',maaneder:'Nora',fullmaaner:'Elsa & Mats',to:'Karin & Lukas',timer:'Leon'};
for(const motiv of MOTIVER) for(const [uttrykk,farge] of [['papir','spekter'],['natt','fjord'],['papir','entone']]){
  const a={...B,motiv,uttrykk,farge,navn:navn[motiv]}; if(motiv==='to') a.merker='Karin & Lukas';
  const t=Date.now(), svg=halo(a), t1=Date.now();
  writeFileSync(new URL(`./ut/halo-${motiv}-${uttrykk}-${farge}.png`,import.meta.url), new Resvg(svg,opt).render().asPng());
  console.log(motiv,uttrykk,farge,`svg ${t1-t} ms, png ${Date.now()-t1} ms, ${(svg.length/1024).toFixed(0)} kB`);
}
for(const z of [0,50,100]) writeFileSync(new URL(`./ut/halo-zoom${z}.png`,import.meta.url), new Resvg(halo({...B,navn:'Astrid',f1:z}),opt).render().asPng());
try{ halo({...B,time:'02:00'}); console.log('FEIL: ingen feil for natt'); }catch(e){ console.log('natt gir',e.message); }
