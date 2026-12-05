// «Where Two Waves Meet» (5.12.2026): to bølgefelt, ett per person, som møtes. Inspirert av patturn.studio (skyvebrytere, sanntid).
// Bølgelengden kommer fra dagen i året hver av dere er født, avstanden mellom kildene fra dagene mellom fødselsdagene.
// Kunden kan forme med tre brytere (bølgelengde, avstand, stillhet) og bla i varianter (seed for akse og fase).
// Samme fil tegner forhåndsvisningen (js/) og trykkfilen (worker/src/). Strek og Piksel er vektor; de andre uttrykkene
// er et innebygd PNG-bilde (res piksler i diameter), kodet her uten bibliotek (CompressionStream 'deflate' = zlib).
import { coord, footer, paperBox, dateIn, lang } from './brand.js';

export const STILER=['strek','relieff','riso','glod','myk','piksel'];
export const FARGER={
  papir:{bg:'#ebe5d6',ink:'#33332f',a:'#a5532f',b:'#8fa08a',natt:'#1f2a36',nattInk:'#e3dccb',warm:'#f2e6cf',sea:'#9fb0b3',sand:'#dcd6c6',hi:[250,247,240],lo:[196,187,165],mid:[214,206,188],emb:'#c86a46'},
  sh:{bg:'#f6f5f1',ink:'#141414',a:'#141414',b:'#141414',natt:'#0f0f0f',nattInk:'#f2f2ee',warm:'#f6f6f2',sea:'#9a9a9a',sand:'#e2e2de',hi:[255,255,253],lo:[178,178,174],mid:[220,220,216],emb:'#ffffff'},
};
const D=220;                      // feltets bredde i egne enheter (motivets diameter)
const CX=375, CY=440, R=300;      // motivet på plakaten (tegneenheter, høyde 1050)
const ymd=s=>String(s).split('-').map(Number);
const doy=([y,m,d])=>(Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/864e5;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function rnd(s){s>>>=0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}

// Naturens valg ut fra fødselsdatoene. L = grunnbølgelengde, S = avstand, R = stillhet (0–100).
export function natur(d1,d2){
  const a=ymd(d1),b=ymd(d2); if(a.some(isNaN)||b.some(isNaN)) return {L:9,S:70,R:40,dager:0};
  const dager=Math.round(Math.abs(Date.UTC(a[0],a[1]-1,a[2])-Date.UTC(b[0],b[1]-1,b[2]))/864e5);
  return {L:9,S:30+dager%80,R:40,dager};
}
export function params({dato1,dato2,L=9,S=70,R=40,variant=1}){
  const a=ymd(dato1),b=ymd(dato2), r=rnd((Number(variant)||1)*7919+11);
  L=clamp(+L||9,5,16); S=clamp(+S||70,10,150); R=clamp(+R||0,0,100);
  return {l1:L*(0.85+0.3*doy(a)/366), l2:L*(0.85+0.3*doy(b)/366), S, g:0.002+R*0.00028, th:(r()-.5)*Math.PI*0.9, p1:r()*6.2832, p2:r()*6.2832};
}
// Antall ringer fra midten til kanten av motivet, for forklaringen i konfiguratoren
export const ringer=l=>Math.round(D/2/l);

function field(P,N){
  const f=new Float32Array(N*N), c=Math.cos(P.th), s=Math.sin(P.th);
  const x1=-c*P.S/2,y1=-s*P.S/2,x2=c*P.S/2,y2=s*P.S/2,k1=6.2832/P.l1,k2=6.2832/P.l2; let m=1e-6;
  for(let j=0;j<N;j++){const y=(j/(N-1)-.5)*D; for(let i=0;i<N;i++){const x=(i/(N-1)-.5)*D;
    const r1=Math.hypot(x-x1,y-y1), r2=Math.hypot(x-x2,y-y2);
    const v=(Math.cos(k1*r1+P.p1)*Math.exp(-r1*P.g)+Math.cos(k2*r2+P.p2)*Math.exp(-r2*P.g))*0.5; f[j*N+i]=v; if(Math.abs(v)>m)m=Math.abs(v);}}
  for(let i=0;i<f.length;i++) f[i]/=m;
  return f;
}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const noise=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)>>>0; h=Math.imul(h^(h>>>13),1274126177)>>>0; return ((h^(h>>>16))>>>0)/4294967296-.5;};

function pixels(P,stil,F,N){
  const f=field(P,N), o=new Uint8Array(N*N*3);
  const pap=hex(F.bg),a=hex(F.a),b=hex(F.b),nat=hex(F.natt),warm=hex(F.warm),sea=hex(F.sea),sand=hex(F.sand),emb=hex(F.emb), gs=N/600;
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){
    const k=j*N+i, v=f[k], n=noise(Math.floor(i/gs),Math.floor(j/gs)); let c;
    if(stil==='relieff'){
      const vx=f[j*N+Math.min(N-1,i+1)]-f[j*N+Math.max(0,i-1)], vy=f[Math.min(N-1,j+1)*N+i]-f[Math.max(0,j-1)*N+i];
      const sh=clamp((-vx*0.8-vy*0.5)*N/60,-1,1); c=sh>0?mix(pap,F.hi,sh):mix(pap,F.lo,-sh);
    }else if(stil==='riso'){
      const t=v+n*0.08; c=t>0.32?mix(pap,b,0.92+n*0.15):t<-0.36?mix(pap,a,(F===FARGER.sh?0.45:0.9)+n*0.15):mix(pap,F.mid,0.15+n*0.2);
    }else if(stil==='glod'){
      c=mix(nat,warm,Math.min(1,Math.max(0,v)**2.2*1.5)); if(v>0.82) c=mix(c,emb,0.25);
    }else{ // myk: myke fargefelt og filmkorn
      const t=(v+1)/2; c=t<.5?mix(sea,sand,t*2):mix(sand,b,(t-.5)*2); c=mix(c,pap,F===FARGER.sh?0.1:0.25).map(x=>x+n*16);
    }
    o[k*3]=clamp(c[0],0,255); o[k*3+1]=clamp(c[1],0,255); o[k*3+2]=clamp(c[2],0,255);
  }
  if(stil==='myk') blur(o,N,Math.max(1,Math.round(N/300)));
  return o;
}
function blur(o,N,r){ // boksfilter med løpende sum, to ganger (vannrett, loddrett)
  const t=new Float32Array(o.length), w=2*r+1;
  for(let pass=0;pass<2;pass++){const src=pass?t:o, dst=pass?o:t, idx=pass?(a,k)=>(k*N+a)*3:(a,k)=>(a*N+k)*3;
    for(let a=0;a<N;a++) for(let ch=0;ch<3;ch++){let s=0;
      for(let k=-r;k<=r;k++) s+=src[idx(a,clamp(k,0,N-1))+ch];
      for(let k=0;k<N;k++){dst[idx(a,k)+ch]=s/w; s+=src[idx(a,Math.min(N-1,k+r+1))+ch]-src[idx(a,Math.max(0,k-r))+ch];}}}
}
// PNG uten bibliotek
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc=(b)=>{let c=0xffffffff;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;};
function chunk(type,data){const o=new Uint8Array(12+data.length),dv=new DataView(o.buffer);dv.setUint32(0,data.length);
  for(let i=0;i<4;i++)o[4+i]=type.charCodeAt(i); o.set(data,8); dv.setUint32(8+data.length,crc(o.subarray(4,8+data.length))); return o;}
async function png(rgb,N){
  const raw=new Uint8Array(N*(N*3+1)); for(let j=0;j<N;j++){raw[j*(N*3+1)]=0; raw.set(rgb.subarray(j*N*3,(j+1)*N*3),j*(N*3+1)+1);}
  const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const ih=new Uint8Array(13),dv=new DataView(ih.buffer); dv.setUint32(0,N); dv.setUint32(4,N); ih[8]=8; ih[9]=2;
  const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',z),chunk('IEND',new Uint8Array(0))];
  let s=''; for(const p of parts) for(let i=0;i<p.length;i+=0x8000) s+=String.fromCharCode.apply(null,p.subarray(i,i+0x8000));
  return 'data:image/png;base64,'+btoa(s);
}
function strek(P,F,ink){
  const sc=2*R/D, c=Math.cos(P.th), s=Math.sin(P.th), o=[];
  for(const [sg,l,ph,col] of [[-1,P.l1,P.p1,ink],[1,P.l2,P.p2,F.a]]){
    const sx=CX+sg*c*P.S/2*sc, sy=CY+sg*s*P.S/2*sc, off=((6.2832-ph)%6.2832)/6.2832*l;
    for(let r=off;r<D*1.2;r+=l){ if(r*sc<0.5) continue;
      o.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${(r*sc).toFixed(2)}" stroke="${col}" stroke-opacity="${Math.max(.12,.95*Math.exp(-r*P.g*0.7)).toFixed(2)}"/>`);}
  }
  return `<defs><clipPath id="bc"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath></defs><g clip-path="url(#bc)" fill="none" stroke-width="1.1">${o.join('')}</g>`;
}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
function piksel(P,F){
  const C=100, f=field(P,C), cell=2*R/C, o=[];
  for(let j=0;j<C;j++) for(let i=0;i<C;i++){
    const x=CX-R+(i+.5)*cell, y=CY-R+(j+.5)*cell; if(Math.hypot(x-CX,y-CY)>R) continue;
    if(((f[j*C+i]+1)/2)**1.3>BAYER[(j&3)*4+(i&3)]) o.push(`<rect x="${(x-cell/2).toFixed(1)}" y="${(y-cell/2).toFixed(1)}" width="${(cell*.86).toFixed(2)}" height="${(cell*.86).toFixed(2)}"/>`);
  }
  return `<g fill="${F.ink}">${o.join('')}</g>`;
}

// Hele plakaten som SVG. res = bildets oppløsning for rasteruttrykkene (forhåndsvisning ca. 520, trykk 2000).
export async function bolger({navn1='', navn2='', dato1, dato2, place, lat, lon, date, L, S, R:ro, variant=1, stil='strek', farge='papir', sprak='en', coords=true, size='50x70', res=520}){
  const F=FARGER[farge]||FARGER.papir, st=STILER.includes(stil)?stil:'strek', P=params({dato1,dato2,L,S,R:ro,variant});
  const glod=st==='glod', bg=glod?F.natt:F.bg, ink=glod?F.nattInk:F.ink;
  let body;
  if(st==='strek') body=strek(P,F,ink);
  else if(st==='piksel') body=piksel(P,F);
  else { const N=Math.round(clamp(res,120,2400)), uri=await png(pixels(P,st,F,N),N);
    body=`<defs><clipPath id="bc"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath></defs><image x="${CX-R}" y="${CY-R}" width="${2*R}" height="${2*R}" clip-path="url(#bc)" preserveAspectRatio="none" href="${uri}"/>`; }
  const n=[navn1,navn2].map(s=>String(s||'').trim()).filter(Boolean).join(' & ');
  const l=lang(sprak)?sprak:'en', [Y,M,Dd]=ymd(date), when=isNaN(Y)?'':` · ${dateIn(l,Y,M,Dd)}`;
  const TITLE={en:'Where two waves meet',no:'Der to bølger møtes',sv:'Där två vågor möts',da:'Hvor to bølger mødes'};
  const l1=n||place, l2=`${TITLE[l]||TITLE.en}${when}`, l3=n?(coords?`${place} · ${coord(lat,lon)}`:place):(coords?coord(lat,lon):null);
  const [vx,vw]=paperBox(size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 1050" width="${vw}" height="1050"><rect x="${vx}" width="${vw}" height="1050" fill="${bg}"/>${body}${footer(l1,l2,l3,ink)}</svg>`;
}
