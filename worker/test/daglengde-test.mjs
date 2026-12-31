// Den raske dagslengden (31.12.2026) skal gi nøyaktig samme svar som å prøve alle 720 stegene, også der sola så vidt når horisonten.
import { dayLength } from '../src/naturmatte.js';
import { sunpos } from '../src/render.js';
import { tzOffsetMin } from '../src/dagen.js';
const S=[[59.91,10.75,'Europe/Oslo'],[66.5,25.7,'Europe/Helsinki'],[69.65,18.96,'Europe/Oslo'],[78.22,15.65,'Arctic/Longyearbyen'],[-33.9,151.2,'Australia/Sydney']];
let feil=0,n=0;
for(const [la,lo,tz] of S) for(let i=0;i<365;i+=2){ const d=new Date(Date.UTC(2027,0,1+i)),m=d.getUTCMonth()+1,D=d.getUTCDate(),u=Date.UTC(2027,m-1,D),b=u-tzOffsetMin(u+12*3600e3,tz)*6e4;
  let k=0; for(let t=1;t<1440;t+=2) if(sunpos(b+t*6e4,la,lo)[1]>-0.833) k++; n++;
  if(Math.abs(k/30-dayLength(la,lo,2027,m,D,tz))>1e-9){feil++; console.log('FEIL',la,lo,m,D);} }
console.log(`${n} døgn, ${feil} avvik`); process.exit(feil?1:0);
