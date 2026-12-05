// Vindblomst: samme tegning som konfiguratoren på almanakknordik.com/wind-flower/ (og vindrose/kilde/vindblomst.py + stormserie.py).
// Årsversjon: 16 kronblad, lengde = andel av årets timer fra retningen (25 % = fullt), salvie -> gull etter andel vind over 6 m/s.
// Dagversjon: 24 kronblad (én per time, midnatt øverst), lengde = middelvind (20 m/s = fullt), farge = vindkast, nål = døgnets retning.
// Tekststil 1 (Classic), 2 (Headline), 5 (Vertical). 50x70 = 750x1050 enheter; 30x40 og 70x100 se paperBox i brand.js.
import { esc, coord, MONTHS, paperBox } from './brand.js';
import { formVal } from './formspec.js';
let PW=1, PO=1;   // «Shape it»: kronbladbredde og omriss (settes av vindblomst() per plakat)
const NIGHT='#1b2226', DARK='#0d1417', SAGE='#a9b48a', GOLD='#e0a060', LIGHT='#e9dcc0', MUTED='#9aa19a';
const f1=n=>n.toFixed(1), up=s=>String(s).toLocaleUpperCase('en');
const fdate=iso=>{const [y,m,d]=iso.split('-').map(Number); return `${d} ${MONTHS[m-1]} ${y}`;};

export function mix(t){const a=[1,3,5].map(i=>parseInt(SAGE.slice(i,i+2),16)), b=[1,3,5].map(i=>parseInt(GOLD.slice(i,i+2),16));
  return '#'+a.map((x,i)=>Math.round(x+(b[i]-x)*t).toString(16).padStart(2,'0')).join('');}
const pol=(cx,cy)=>(a,r)=>[cx+r*Math.sin(a*Math.PI/180), cy-r*Math.cos(a*Math.PI/180)];
function petal(P,a,hw,r0,r1,fill,sw){const p0=P(a-hw,r0),p1=P(a+hw,r0),q0=P(a-hw*.9,r1),q1=P(a+hw*.9,r1),w=Math.hypot(q0[0]-q1[0],q0[1]-q1[1])/2;
  return `<path d="M${f1(p0[0])},${f1(p0[1])} L${f1(q0[0])},${f1(q0[1])} A${f1(w)},${f1(w)} 0 1 1 ${f1(q1[0])},${f1(q1[1])} L${f1(p1[0])},${f1(p1[1])} Z" fill="${fill}" stroke="${DARK}" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;}

// H: 36 retninger (10°) x 7 fartsklasser (2 m/s), antall timer.
export function hoursToH(speed, dir){const H=Array.from({length:36},()=>[0,0,0,0,0,0,0]);
  speed.forEach((sp,i)=>{const d=dir[i]; if(sp==null||d==null) return; H[Math.round(d/10)%36][Math.min(6,Math.floor(sp/2))]++;}); return H;}

export function flower(H,cx,cy,s){const P=pol(cx,cy), sec=Array.from({length:16},()=>[0,0,0,0,0,0,0]);
  for(let k=0;k<36;k++){const j=Math.round(k*10/22.5)%16; for(let b=0;b<7;b++) sec[j][b]+=H[k][b];}
  const tot=sec.flat().reduce((a,b)=>a+b,0); let o='';
  sec.forEach((c,j)=>{const n=c.reduce((a,b)=>a+b,0); if(!n) return;
    const r=(70+230*Math.min(1,Math.sqrt(n/tot/.25)))*s, strong=(c[3]+c[4]+c[5]+c[6])/n;
    o+=petal(P,j*22.5,9.5*PW,48*s,r-26*s,mix(Math.min(1,strong*2.2)),3*s*PO);});
  return o+`<circle cx="${cx}" cy="${cy}" r="${f1(52*s)}" fill="${DARK}"/>`;}

export function dayFlower(hrs,cx,cy,s){const P=pol(cx,cy); let o='',u=0,v=0;
  hrs.forEach(([d,sp,g],h)=>{const r=(70+225*Math.min(1,sp/20))*s, col=g<20?mix(Math.min(1,g/20)):g<28?'#c86a46':'#a5532f';
    o+=petal(P,h*15,5.6*PW,48*s,r-18*s,col,3*PO); u+=sp*Math.sin(d*Math.PI/180); v+=sp*Math.cos(d*Math.PI/180);});
  const [x,y]=P(Math.atan2(u,v)*180/Math.PI,40*s);
  return o+`<circle cx="${cx}" cy="${cy}" r="${f1(52*s)}" fill="${DARK}"/><line x1="${cx}" y1="${cy}" x2="${f1(x)}" y2="${f1(y)}" stroke="${LIGHT}" stroke-width="2.5" stroke-linecap="round"/>`;}

// Uten nettleser kan vi ikke måle tekst, så lange navn krympes etter et anslag (litt forsiktig, så teksten aldri går utenfor arket).
const EM={Jost:{up:.66,mixed:.52}, Inter:{up:.72,mixed:.56}};
function t(x,y,s,fam,size,w=400,ls=0,anchor='middle',fill=LIGHT,extra='',fit=680){
  const k=EM[fam][s===up(s)?'up':'mixed'], est=[...s].length*(size*k+ls);
  if(est>fit){const q=fit/est; size*=q; ls*=q;}
  return `<text x="${x}" y="${y}" font-family="${fam}" font-weight="${w}" font-size="${f1(size)}" letter-spacing="${f1(ls)}" text-anchor="${anchor}" fill="${fill}" ${extra}>${esc(s)}</text>`;}

const J=(...p)=>p.filter(x=>x!==''&&x!=null).join(' · ');
function yearInner(st,n,year,la,lo,H,sc){const c=sc?coord(la,lo):'';
  if(st==='2') return t(375,120,up(n),'Jost',54,300,16)+flower(H,375,500,1.05)+t(377,975,J('WIND',year,c),'Inter',12,500,3.6);
  if(st==='5') return flower(H,400,520,1.05)+t(0,0,up(n),'Jost',64,300,22,'start',LIGHT,'transform="translate(105,960) rotate(-90)"',880)
    +t(0,0,J(year,c),'Inter',12,500,3.6,'start',MUTED,'transform="translate(135,960) rotate(-90)"',880);
  return flower(H,375,465,1.15)+t(375,950,n,'Jost',30)+t(377,987,up(J(year,c)),'Inter',13,500,3.9);}
function dayInner(st,n,title,storm,iso,la,lo,hrs,sc){const c=sc?coord(la,lo):'', date=fdate(iso), big=title||n;
  if(st==='2') return t(375,122,up(big),'Jost',58,300,18)+dayFlower(hrs,375,490,1.05)+t(377,975,up(title?J(n,date,c):J(date,c)),'Inter',12,500,3.2);
  if(st==='5') return dayFlower(hrs,410,500,1.05)+t(0,0,up(big),'Jost',66,300,22,'start',LIGHT,'transform="translate(108,975) rotate(-90)"',880)
    +t(0,0,up(title?`${n} · ${date}`:date),'Inter',12,500,3.6,'start',MUTED,'transform="translate(138,975) rotate(-90)"',880);
  return dayFlower(hrs,375,450,1.1)+t(375,920,storm?`Storm ${title}`:big,'Jost',34)+t(375,955,title?`${n} · ${date}`:date,'Jost',20,300,0,'middle',MUTED)+t(377,990,c,'Inter',12,500,3.6);}

// o: {version:'year'|'day', style:'1'|'2'|'5', size:'30x40'|'50x70'|'70x100', name, lat, lon, coords (false = uten koordinater), year, H}  eller  {..., date, hrs, title, storm}
export function vindblomst(o){
  const st=['1','2','5'].includes(String(o.style))?String(o.style):'1';
  PW=formVal('vindblomst','f1',o.f1); PO=formVal('vindblomst','f2',o.f2);
  const inner=o.version==='day'?dayInner(st,o.name,o.title||'',!!o.storm,o.date,o.lat,o.lon,o.hrs,o.coords!==false):yearInner(st,o.name,o.year,o.lat,o.lon,o.H,o.coords!==false);
  const [x,w]=paperBox(o.size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} 1050" width="${w}" height="1050"><rect x="${x}" width="${w}" height="1050" fill="${NIGHT}"/>${inner}</svg>`;
}
