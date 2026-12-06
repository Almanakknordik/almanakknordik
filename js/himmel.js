// Himmelfarge-modellen (6.12.2026), flyttet fra naturfarger/kilde/himmel.py. Samme fil i js/ og worker/src/.
// Enkeltspredning i sfærisk atmosfære: Rayleigh (luft), Mie (dis), ozon (Chappuis-båndet, viktig for den blå timen).
// Spektralt 380–720 nm (18 bølgelengder), til farge med CIE 1931-kurver (Wyman 2013-tilnærming), sRGB.
// Ærlige forenklinger: ingen ekte multippel spredning (grovt tillegg), fast standard-dis, ingen skyer, ingen lysforurensning.
export const LAM=Array.from({length:18},(_,i)=>380+20*i);
const L=LAM.length, RE=6360e3, RA=6420e3, HR=8000, HM=1200, G=.76;
const BR=LAM.map(l=>13.5e-6*Math.pow(550/l,4.08)), BM=21e-6, BME=BM*1.11, KO=LAM.map(l=>2.4e-6*Math.exp(-(((l-590)/80)**2)));
const gs=(l,mu,s1,s2)=>Math.exp(-.5*(((l-mu)/(l<mu?s1:s2))**2));
const XB=LAM.map(l=>1.056*gs(l,599.8,37.9,31)+.362*gs(l,442,16,26.7)-.065*gs(l,501.1,20.4,26.2));
const YB=LAM.map(l=>.821*gs(l,568.8,46.9,40.5)+.286*gs(l,530.9,16.3,31.1));
const ZB=LAM.map(l=>1.217*gs(l,437,11.8,36)+.681*gs(l,459,26,13.8));
const M=[[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.204,1.057]];
const planck=l=>{l*=1e-9; return 1/(l**5*(Math.exp(1.4388e-2/(l*5778))-1));};
export const SUN=(()=>{const s=LAM.map(planck), m=s.reduce((a,b)=>a+b,0)/L; return s.map(v=>v/m);})();
export const MOON_ALB=LAM.map(l=>.065+(.135-.065)*(l-380)/340);   // månen er svakt rødlig
const xyz=S=>{let x=0,y=0,z=0; for(let i=0;i<L;i++){x+=S[i]*XB[i];y+=S[i]*YB[i];z+=S[i]*ZB[i];} return [x,y,z];};
const lin=([x,y,z])=>M.map(r=>r[0]*x+r[1]*y+r[2]*z);
const WB=lin(xyz(SUN));
export const lum=S=>xyz(S)[1];
export const spec2rgb=S=>lin(xyz(S)).map((v,i)=>v/WB[i]);   // lineær sRGB, hvitbalansert mot sollys
const enc=x=>{x=Math.max(0,Math.min(1,x)); return x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055;};
export const tonemap=(rgb,ex)=>rgb.map(v=>{const x=Math.max(0,v*ex); return enc(x/(1+x));});
export function calm(c,sat=.72,toward=[.92,.90,.84],k=0){ const y=.2126*c[0]+.7152*c[1]+.0722*c[2]; return c.map((v,i)=>(y+(v-y)*sat)*(1-k)+toward[i]*k); }
export const hex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');

const dens=h=>[Math.exp(-h/HR),Math.exp(-h/HM),Math.max(0,1-Math.abs(h-25e3)/15e3)];
function toTop(P,d){ const b=P[0]*d[0]+P[1]*d[1]+P[2]*d[2], c=P[0]*P[0]+P[1]*P[1]+P[2]*P[2]-RA*RA; return -b+Math.sqrt(Math.max(b*b-c,0)); }
function hitsEarth(P,d){ const b=P[0]*d[0]+P[1]*d[1]+P[2]*d[2], c=P[0]*P[0]+P[1]*P[1]+P[2]*P[2]-RE*RE; return b<0&&b*b-c>0; }
function optical(P,d,n=16){ const T=toTop(P,d); let r=0,m=0,o=0;
  for(let k=0;k<n;k++){ const u=(k+.5)/n, t=T*u*u, dt=T*2*u/n, q=[P[0]+t*d[0],P[1]+t*d[1],P[2]+t*d[2]], h=Math.hypot(...q)-RE, [a,b,c]=dens(h); r+=a*dt; m+=b*dt; o+=c*dt; }
  return [r,m,o]; }
const O=[0,RE+2,0];
// Himmelspektrum for én synsretning (høyde, asimut i forhold til solen, grader) og solhøyde (grader)
export function sky(elev,azrel,sunElev,{N=40,haze=1}={}){
  const e=elev*Math.PI/180, a=azrel*Math.PI/180, d=[Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a)];
  const se=sunElev*Math.PI/180, s=[Math.cos(se),Math.sin(se),0], T=toTop(O,d), mu=d[0]*s[0]+d[1]*s[1];
  const pr=3/(16*Math.PI)*(1+mu*mu), pm=3/(8*Math.PI)*((1-G*G)*(1+mu*mu))/((2+G*G)*Math.pow(1+G*G-2*G*mu,1.5));
  const out=new Float64Array(L); let cr=0,cm=0,co=0;
  for(let k=0;k<N;k++){ const u=(k+.5)/N, t=T*u*u, ds=T*2*u/N, P=[O[0]+t*d[0],O[1]+t*d[1],O[2]+t*d[2]], h=Math.hypot(...P)-RE, [r,m,o]=dens(h);
    const r0=cr+r*ds/2, m0=cm+m*ds/2, o0=co+o*ds/2; cr+=r*ds; cm+=m*ds; co+=o*ds;
    if(hitsEarth(P,s)) continue;
    const [lr,lm,lo]=optical(P,s);
    for(let i=0;i<L;i++){ const tau=(r0+lr)*BR[i]+haze*(m0+lm)*BME+(o0+lo)*KO[i];
      out[i]+=Math.exp(-tau)*(r*ds*BR[i]*pr+haze*m*ds*BM*pm)*SUN[i]; } }
  return out;
}
// Transmisjon gjennom lufta for lys fra et himmellegeme i høyde elev (grader)
export function transmit(elev,haze=1){ const e=Math.max(elev,-1)*Math.PI/180, [r,m,o]=optical(O,[Math.cos(e),Math.sin(e),0],64);
  return LAM.map((_,i)=>Math.exp(-(r*BR[i]+haze*m*BME+o*KO[i]))); }
