// Tegner vindblomst-plakater lokalt (uten Stripe/Gelato) med lagrede data: test/ut/vindblomst-*.png
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { vindblomst } from '../src/vindblomst.js';
await initWasm(readFileSync(new URL('../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const fonts=['Jost-Light','Jost-Regular','Inter-Regular','Inter-Medium'].map(f=>readFileSync(new URL(`../fonts/${f}.ttf`,import.meta.url)));
const png=(svg,w)=>new Resvg(svg,{fitTo:{mode:'width',value:w},font:{fontBuffers:fonts,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
const K=process.env.VINDKILDE||new URL('../../vindrose/kilde/',import.meta.url).pathname;
const alle=JSON.parse(readFileSync(K+'alle_2025.json')), storms=JSON.parse(readFileSync(K+'stormer.json'));
const H=b64=>{const b=Buffer.from(b64,'base64'),o=[];for(let k=0;k<36;k++){const r=[];for(let j=0;j<7;j++)r.push(b.readUInt16LE((k*7+j)*2));o.push(r);}return o;};
mkdirSync(new URL('./ut/',import.meta.url),{recursive:true});
const out=(n,svg,w=1000)=>writeFileSync(new URL(`./ut/vindblomst-${n}.png`,import.meta.url),png(svg,w));
for(const s of ['1','2','5']){
  out(`aar-oslo-${s}`, vindblomst({version:'year',style:s,size:'50x70',name:'Oslo',lat:59.91,lon:10.75,year:2025,H:H(alle.Oslo.H)}));
  out(`storm-kyrill-${s}`, vindblomst({version:'day',style:s,size:'50x70',name:'Berlin',lat:52.52,lon:13.40,date:storms.Berlin.day,hrs:storms.Berlin.hours,title:'Kyrill',storm:true}));
}
out('aar-longyearbyen-5-30x40', vindblomst({version:'year',style:'5',size:'30x40',name:'Longyearbyen',lat:78.22,lon:15.65,year:2025,H:H(alle.Longyearbyen.H)}));
out('egen-dag-2-lang-tittel', vindblomst({version:'day',style:'2',size:'50x70',name:'København',lat:55.68,lon:12.57,date:'2013-10-28',hrs:storms['København'].hours,title:'Our wedding day in the storm'}));
out('aar-oslo-2-uten-koordinater', vindblomst({version:'year',style:'2',size:'50x70',name:'Grünerløkka',lat:59.92,lon:10.76,year:2025,H:H(alle.Oslo.H),coords:false}));
// Trykkstørrelse: 50x70 i 300 DPI må gå igjennom
const big=png(vindblomst({version:'year',style:'1',size:'50x70',name:'Oslo',lat:59.91,lon:10.75,year:2025,H:H(alle.Oslo.H)}),5906);
console.log('ok, 300 DPI 50x70:', (big.length/1e6).toFixed(1), 'MB');
