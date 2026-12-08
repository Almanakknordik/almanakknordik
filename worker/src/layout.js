// Layout (5.12.2026): fire tekstoppsett og luft rundt motivet, felles for alle plakatene som bruker footer() i brand.js.
// Virker på den ferdige SVG-en: bunnteksten (tekst med y ≥ 900) tas ut og settes på nytt, resten (motivet) flyttes og skaleres.
//   classic  – som før: motivet øverst, teksten sentrert nederst
//   headline – navnet stort øverst i Jost Light versaler, resten nederst
//   vertical – navnet loddrett langs venstre kant, motivet litt til høyre
//   quiet    – bare motivet, med navn, dato og sted i én liten linje nederst
//   gallery  – tynn ramme rundt motiv og tekst, som et kunsttrykk (forklaringslinjen står under rammen)
//   editorial– teksten venstrestilt nederst med en kort strek over, som i et magasin
//   museum   – en hårstrek over hele bredden, navnet til venstre og detaljene til høyre, som et museumsskilt
//   romantic – navnet i kursiv antikva (Cormorant Garamond), detaljene i små versaler; til bryllup og barnefødsler
//   statement– navnet i store versaler over hele bredden nederst, motivet litt mindre
//   orbit    – navn og detaljer i en bue under motivet
// (Curly 5.12.2026: «Vi skal treffe folk, folk skal ikke treffe oss» – derfor mange ulike smaker.)
// marg: 0,7–1,15 (1 = som før). Mindre tall gir mindre motiv og mer papir rundt.
// Samme fil i js/ og worker/src/, så forhåndsvisning og trykkfil blir like.
export const OPPSETT=['classic','headline','vertical','quiet','gallery','editorial','museum','romantic','statement','orbit'];
export const OPPSETT_NAVN={classic:'Classic',headline:'Headline',vertical:'Vertical',quiet:'Quiet',gallery:'Gallery',editorial:'Editorial',museum:'Museum',romantic:'Romantic',statement:'Statement',orbit:'Orbit'};
// Venstre og høyre tekstkant ut fra papirformatet i viewBox (30x40 er bredere, 70x100 smalere enn 750)
export const kanter=svg=>{const v=(svg.match(/viewBox="([-\d.]+) [-\d.]+ ([\d.]+)/)||[]).slice(1).map(Number); const x=v.length?v[0]:0, w=v.length?v[1]:750; return [+(x+70).toFixed(2),+(x+w-70).toFixed(2),x,w];};
// Hvor kundens egne linje (brand.js ownLine) står i hver layout: attributter + skrift
const SERIF='Cormorant Garamond';
export const EGEN_LINJE={
  headline:{a:'x="375" y="168" text-anchor="middle"'},
  vertical:{a:'x="0" y="0" text-anchor="start" transform="translate(186,975) rotate(-90)"'},
  quiet:{a:'x="375" y="966" text-anchor="middle"'},
  gallery:{a:'x="375" y="906" text-anchor="middle"'},
  editorial:{a:(L)=>`x="${L}" y="896" text-anchor="start"`},
  museum:{a:(L,R)=>`x="${R}" y="905" text-anchor="end"`},
  romantic:{a:'x="375" y="902" text-anchor="middle"',fam:SERIF,w:400,size:22,extra:' font-style="italic"'},
  statement:{a:'x="375" y="886" text-anchor="middle"'},
  orbit:{a:'x="375" y="955" text-anchor="middle"'},
};
export const MARG={min:.7,max:1.15,step:.01,def:1};
export const margVal=v=>{const x=Number(v); return Number.isFinite(x)&&v!==''&&v!=null?Math.min(MARG.max,Math.max(MARG.min,x)):MARG.def;};
const CY=470;   // motivets midtpunkt på alle plakatene (høyde 1050), brukt når det skaleres
const attr=(t,a)=>(t.match(new RegExp(` ${a}="([^"]*)"`))||[])[1];
const inner=t=>t.replace(/^<text\b[^>]*>/,'').replace(/<\/text>$/,'');
const upper=s=>s.toLocaleUpperCase('en').replace(/&(AMP|LT|GT|QUOT);/g,m=>m.toLowerCase());
const plain=s=>s.replace(/&(amp|lt|gt|quot);/g,'x');   // for lengdeanslag
const fit=(s,size,ls,max,k)=>{const est=[...plain(s)].length*(size*k+ls); return est>max?max/est:1;};
const T=(x,y,fam,w,size,ls,fill,anchor,txt,extra='')=>`<text x="${x}" y="${y}" font-family="${fam}" font-weight="${w}" font-size="${+size.toFixed(2)}" letter-spacing="${+ls.toFixed(2)}" text-anchor="${anchor}" fill="${fill}"${extra}>${txt}</text>`;

export function layout(svg,{oppsett='classic',marg=1}={}){
  const lay=OPPSETT.includes(oppsett)?oppsett:'classic', s=margVal(marg);
  if(lay==='classic'&&s===1) return svg;
  const m=svg.match(/^(<svg\b[^>]*>)([\s\S]*)<\/svg>\s*$/); if(!m) return svg;
  let body=m[2], bg='';
  const b=body.match(/^\s*<rect\b[^>]*height="1050"[^>]*\/>/); if(b){bg=b[0]; body=body.slice(b[0].length);}
  const foot=[];
  body=body.replace(/<text\b[^>]*>[^<]*<\/text>/g,t=>{const y=+attr(t,'y'); if(y>=900&&!/transform=/.test(t)){foot.push(t);return '';} return t;});
  if(!foot.length) return svg;
  const title=foot.find(t=>/font-family="Jost"/.test(t)), rest=foot.filter(t=>t!==title), fill=attr(title||foot[0],'fill')||'#33332f';
  let dx=0, dy=0, k=s, text=''; const [L,R,VX,VW]=kanter(m[1]);
  if(lay==='classic') text=foot.join('');
  else if(lay==='headline'){
    const t=title?upper(inner(title)):'', q=fit(t,50,15,660,.66);
    text=(t?T(375,128,'Jost',300,50*q,15*q,fill,'middle',t):'')+rest.map((r,i)=>r.replace(/ y="[\d.]+"/,` y="${rest.length>1?[962,987][i]:987}"`)).join('');
    dy=35; k=s*.93;
  } else if(lay==='vertical'){
    const t=title?upper(inner(title)):'', q=fit(t,56,18,860,.66);
    text=(t?T(0,0,'Jost',300,56*q,18*q,fill,'start',t,' transform="translate(108,975) rotate(-90)"'):'')
      +rest.map((r,i)=>{const tx=inner(r), qq=fit(tx,12,3.6,860,.72); return T(0,0,'Inter',500,12*qq,3.6*qq,fill,'start',tx,` fill-opacity="${i?.6:.8}" transform="translate(${136+i*20},975) rotate(-90)"`);}).join('');
    dx=60; dy=55; k=s*.88;
  } else if(lay==='gallery'){
    const t=title?inner(title):'', q=fit(t,26,4,560,.6);
    text=`<rect x="${VX+40}" y="40" width="${VW-80}" height="950" fill="none" stroke="${fill}" stroke-opacity=".55" stroke-width=".8"/>`
      +(t?T(375,932,'Jost',300,26*q,4*q,fill,'middle',t):'')
      +rest.map((r,i)=>{const tx=inner(r),qq=fit(tx,9.5,2.6,560,.72); return T(375,[956,972][i]??972,'Inter',500,9.5*qq,2.6*qq,fill,'middle',tx,' fill-opacity=".75"');}).join('');
    dy=-15; k=s*.84;
  } else if(lay==='editorial'){
    const t=title?inner(title):'', q=fit(t,36,1,R-L,.58);
    text=`<line x1="${L}" y1="912" x2="${L+40}" y2="912" stroke="${fill}" stroke-width="1.2"/>`
      +(t?T(L,950,'Jost',300,36*q,1*q,fill,'start',t):'')
      +rest.map((r,i)=>{const tx=inner(r),qq=fit(tx,10.5,2.4,R-L,.72); return T(L,[975,992][i]??992,'Inter',500,10.5*qq,2.4*qq,fill,'start',tx,` fill-opacity="${i?.6:.8}"`);}).join('');
    dy=-20; k=s*.9;
  } else if(lay==='museum'){
    const t=title?inner(title):'', q=fit(t,24,.5,300,.58);
    text=`<line x1="${L}" y1="928" x2="${R}" y2="928" stroke="${fill}" stroke-opacity=".6" stroke-width=".8"/>`
      +(t?T(L,962,'Jost',400,24*q,.5*q,fill,'start',t):'')
      +rest.map((r,i)=>{const tx=inner(r),qq=fit(tx,9,1.8,300,.72); return T(R,[955,972][i]??972,'Inter',500,9*qq,1.8*qq,fill,'end',tx,` fill-opacity="${i?.6:.8}"`);}).join('');
    dy=-10; k=s*.92;
  } else if(lay==='romantic'){
    const t=title?inner(title):'', q=fit(t,50,0,640,.42);
    text=(t?T(375,948,SERIF,400,50*q,0,fill,'middle',t,' font-style="italic"'):'')
      +rest.map((r,i)=>{const tx=upper(inner(r)),qq=fit(tx,13,3.2,640,.62); return T(375,[976,996][i]??996,SERIF,400,13*qq,3.2*qq,fill,'middle',tx,' fill-opacity=".85"');}).join('');
    dy=-5; k=s*.9;
  } else if(lay==='statement'){
    const t=title?upper(inner(title)):'', q=fit(t,96,2,660,.62);
    const details=rest.map(inner).join(' · '), qq=fit(details,10,2.6,660,.72);
    text=(details?T(375,918,'Inter',500,10*qq,2.6*qq,fill,'middle',details,' fill-opacity=".75"'):'')+(t?T(375,990,'Jost',400,96*q,2*q,fill,'middle',t):'');
    dy=-35; k=s*.84;
  } else if(lay==='orbit'){
    const parts=[title?inner(title):'',...rest.map(inner)].filter(Boolean), line=upper(parts.join('  ·  '));
    const R=300, OY=600, Lb=Math.PI*R*.74, q=fit(line,13,3.4,Lb,.72);   // buen ligger under motivet (bunn y 900), endene godt utenfor
    text=`<defs><path id="an-orbit" d="M ${375-R} ${OY} A ${R} ${R} 0 0 0 ${375+R} ${OY}"/></defs>`
      +`<text font-family="Inter" font-weight="500" font-size="${+(13*q).toFixed(2)}" letter-spacing="${+(3.4*q).toFixed(2)}" fill="${fill}" fill-opacity=".85" text-anchor="middle"><textPath href="#an-orbit" startOffset="50%">${line}</textPath></text>`;
    dy=-15; k=s*.78;
  } else { // quiet
    const parts=[title?inner(title):'',...rest.map(inner)].filter(Boolean), line=parts.join(' · '), q=fit(line,9,2.2,640,.72);
    text=T(375,990,'Inter',500,9*q,2.2*q,fill,'middle',upper(line),' fill-opacity=".8"');
    dy=60; k=s*1.08;
  }
  const g=`<g data-lay="${lay}" transform="translate(${375+dx} ${CY+dy}) scale(${+k.toFixed(4)}) translate(-375 -${CY})">${body}</g>`;
  return `${m[1]}${bg}${g}${text}</svg>`;
}

// Tekst på plakaten (8.12.2026). Curly: «Vi skal nok fjerne så meget tekst som muligt og så kan man velge til … Måske bare en dato. Der det gir mening … Helt kort.»
//   dato – standard: bare en kort dato (21.06.2027), eller året på årsplakatene, i én liten linje nederst
//   sted – stedet og den korte datoen
//   alt  – hele bunnteksten som før (navn/tittel, dato, sted, koordinater) – og da gjelder Layout-valgene fullt ut
// Bunnteksten (tekst med y ≥ 900 uten transform, som i layout()) tas ut før layout(); alle=true tar ut all tekst (Vindblomst).
// Kundens egen linje og forklaringslinjen legges på etterpå (brand.js withCredit) og velges til for seg.
export const TEKST=['dato','sted','alt'];
export const TEKST_NAVN={dato:'Just the date',sted:'Date and place',alt:'Full text'};
export const tekstVal=v=>TEKST.includes(v)?v:'dato';
const escT=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kortDato=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m?`${m[3]}.${m[2]}.${m[1]}`:'';};
// Den korte teksten: Lanes of Light «Moons» viser et liv (2019–2026), ellers datoen, ellers året.
export function kortTekst({motiv, born, until, date, year}={}){
  if(motiv==='moons'&&/^\d{4}/.test(String(born||''))&&until) return `${String(born).slice(0,4)}–${until}`;
  if((motiv==='disc'||motiv==='field')&&year) return String(year);
  return kortDato(date)||(year?String(year):'');
}
export function tekst(svg,{niva='dato',place='',alle=false,...a}={}){
  const n=tekstVal(niva); if(n==='alt') return svg;
  const m=svg.match(/^(<svg\b[^>]*>)([\s\S]*)<\/svg>\s*$/); if(!m) return svg;
  let jf=null, af=null;   // farge: tittelens (Jost), ellers første fjernede tekst
  const body=m[2].replace(/<text\b[^>]*>[^<]*<\/text>/g,t=>{const y=+attr(t,'y');
    if(alle||(y>=900&&!/transform=/.test(t))){ if(!jf&&/font-family="Jost"/.test(t)) jf=attr(t,'fill'); af=af||attr(t,'fill'); return ''; } return t;});
  const fill=jf||af;
  const line=[n==='sted'?place:'',kortTekst(a)].filter(Boolean).join(' · ');
  const txt=line?T(377,987,'Inter',500,13,3.9,fill||'#33332f','middle',escT(upper(line))):'';
  return `${m[1]}${body}${txt}</svg>`;
}
