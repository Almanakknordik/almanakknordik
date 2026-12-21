// Merkevareguiden (28.11.2026): Jost + Inter, én rust, forsiden bare sted, år og koordinater.
import { EGEN_LINJE, kanter } from './layout.js';   // egen linje i valgt layout (5.12.2026)
import { GRUNN } from './tokens.js';           // felles fargesett (21.12.2026)
export const PAPER=GRUNN.papir, INK=GRUNN.blekk, RUST=GRUNN.rust, RUST_DARK=GRUNN.rustLys, CYAN=GRUNN.cyan;
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const coord=(lat,lon)=>`${Math.abs(lat).toFixed(2)}°${lat>=0?'N':'S'} ${Math.abs(lon).toFixed(2)}°${lon>=0?'E':'W'}`;
// Papirformat i tegneenheter (høyde alltid 1050): [x, bredde]. 50x70 = 750 bred; 30x40 (3:4) litt bredere; 70x100 (7:10) litt smalere.
export const paperBox=size=>size==='30x40'?[-18.75,787.5]:size==='70x100'?[7.5,735]:[0,750];
export const SIZES=['30x40','50x70','70x100'];
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const dateEN=(y,m,d)=>`${d} ${MONTHS[m-1]} ${y}`;
// Jost-tekst (titler, stedsnavn) og Inter-etikett (versaler, sporing 0,3 em).
export const J=(x,y,size,txt,fill=INK,weight=400)=>`<text x="${x}" y="${y}" font-family="Jost" font-weight="${weight}" font-size="${size}" text-anchor="middle" fill="${fill}">${esc(txt)}</text>`;
export const I=(x,y,size,txt,fill=INK,ls=0.3)=>`<text x="${x+size*ls/2}" y="${y}" font-family="Inter" font-weight="500" font-size="${size}" letter-spacing="${(size*ls).toFixed(2)}" text-anchor="middle" fill="${fill}">${esc(String(txt).toUpperCase())}</text>`;
// Tekstblokk nederst: linje 1 Jost 400/30, linje 2 (og 3) Inter 13. Siste grunnlinje y=987 (6 % over nedre kant).
export function footer(line1,line2,line3=null,fill=INK){
  const ys=line3?[931,962,987]:[950,987];
  return J(375,ys[0],30,line1,fill)+I(375,ys[1],13,line2,fill)+(line3?I(375,ys[2],13,line3,fill):'');
}

// Språk for personlige plakater i egen nettbutikk (Etsy-plakatene er alltid engelske).
export const LANGS={
  en:{months:MONTHS, date:(y,m,d,M)=>`${d} ${M[m-1]} ${y}`,
      sky:['clear sky','few clouds','partly cloudy','overcast','drizzle','rain','snow'], wind:['calm','light breeze','fresh breeze','gale','storm'],
      occ:{bryllup:'Our wedding day', mottes:'The day we met', hjem:'Our first home'}},
  no:{months:['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'], date:(y,m,d,M)=>`${d}. ${M[m-1]} ${y}`,
      sky:['klar himmel','lettskyet','delvis skyet','overskyet','yr','regn','snø'], wind:['vindstille','svak vind','frisk bris','kuling','storm'],
      occ:{bryllup:'Dagen vi giftet oss', mottes:'Dagen vi møttes', hjem:'Vårt første hjem'}},
  sv:{months:['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'], date:(y,m,d,M)=>`${d} ${M[m-1]} ${y}`,
      sky:['klar himmel','lätt molnighet','halvklart','mulet','duggregn','regn','snö'], wind:['vindstilla','svag vind','frisk vind','hård vind','storm'],
      occ:{bryllup:'Dagen vi gifte oss', mottes:'Dagen vi möttes', hjem:'Vårt första hem'}},
  da:{months:['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'], date:(y,m,d,M)=>`${d}. ${M[m-1]} ${y}`,
      sky:['klar himmel','let skyet','delvis skyet','overskyet','støvregn','regn','sne'], wind:['vindstille','svag vind','frisk vind','kuling','storm'],
      occ:{bryllup:'Dagen vi blev gift', mottes:'Dagen vi mødtes', hjem:'Vores første hjem'}},
};
export const lang=l=>LANGS[l]||LANGS.en;
export const dateIn=(l,y,m,d)=>{const L=lang(l);return L.date(y,m,d,L.months);};

// Kundens egen linje: plasseres 46 enheter over bunntekstens tittel (Jost 30), i tittelens farge. Maks 60 tegn.
export const LINE_MAX=60;
export function ownLine(svg, line){
  const t=String(line||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,LINE_MAX); if(!t) return svg;
  // Layout (layout.js): Headline under tittelen øverst, Vertical som egen loddrett linje, Quiet rett over den lille linjen nederst.
  const lay=(svg.match(/<g data-lay="(\w+)"/)||[])[1];
  if(lay&&EGEN_LINJE[lay]){ const fill=(svg.match(/<text\b[^>]*font-family="(?:Jost|Inter|Cormorant Garamond)"[^>]*fill="([^"]+)"/)||[])[1]||'#8b8f86', o=EGEN_LINJE[lay];
    const [L,R]=kanter(svg), a=typeof o.a==='function'?o.a(L,R):o.a;
    return svg.replace(/<\/svg>\s*$/, `<text ${a} font-family="${o.fam||'Jost'}" font-weight="${o.w||300}" font-size="${o.size||19}"${o.extra||''} fill="${fill}" fill-opacity="0.9">${esc(t)}</text></svg>`); }
  // Tittelen (Jost 400/30) kan ha flere attributter imellom (Vindblomst har letter-spacing), så hvert attributt leses for seg.
  const hits=[...svg.matchAll(/<text\b[^>]*>/g)].map(m=>m[0]).filter(t=>/font-family="Jost"/.test(t)&&/font-weight="400"/.test(t)&&/font-size="30"/.test(t)&&/text-anchor="middle"/.test(t))
    .map(t=>[t,(t.match(/ x="([\d.]+)"/)||[])[1],(t.match(/ y="([\d.]+)"/)||[])[1],(t.match(/ fill="([^"]+)"/)||[])[1]]).filter(h=>h[1]&&h[2]&&h[3]);
  // Uten Jost 30-tittel (f.eks. Vindblomst Headline/Vertical): tittelfargen fra første Jost-tekst, og linjen rett over bunnteksten.
  const tags=[...svg.matchAll(/<text\b[^>]*>/g)].map(m=>m[0]), jost=tags.find(t=>/font-family="Jost"/.test(t)&&!/fill-opacity/.test(t));
  const foot=tags.filter(t=>!/transform=/.test(t)&&/font-family="Inter"/.test(t)&&!/font-size="6\.5"/.test(t)).map(t=>+((t.match(/ y="([\d.]+)"/)||[])[1])).filter(y=>y>900&&y<1000);
  const h=hits[hits.length-1], x=h?h[1]:375, y=h?+h[2]-46:foot.length?Math.min(...foot)-34:884, fill=h?h[3]:((jost||'').match(/ fill="([^"]+)"/)||[])[1]||'#8b8f86';
  return svg.replace(/<\/svg>\s*$/, `<text x="${x}" y="${y}" font-family="Jost" font-weight="300" font-size="19" text-anchor="middle" fill="${fill}" fill-opacity="0.9">${esc(t)}</text></svg>`);
}

// Kreditering som lisensene krever, i liten skrift nederst på plakaten (under bunnteksten, y ≤ 987).
// Siste grunnlinje y=1013 (2.12.2026, før 1034): minst 3 % fri kant nederst, så ramme og oppheng ikke dekker linjen.
// Værdata: CC BY 4.0. Stedsoppslag via OpenStreetMap: ODbL.
export const CREDIT_WEATHER = 'Weather data: ECMWF IFS and Copernicus ERA5 via Open-Meteo (CC BY 4.0)';
export const CREDIT_PLACE = 'Place © OpenStreetMap contributors';
export const CREDIT_TIDE = 'Tide data: Kartverket (CC BY 4.0)';
// caption: forklaringslinjen (se captions.js). align 'end' legger linjen nede til høyre (Vindblomst med loddrett tekst).
// line: kundens egen linje (2.12.2026), Jost Light rett over navnet/stedet i bunnteksten, i samme farge.
export function withCredit(svg, {weather=false, tide=false, place=false, caption='', align='middle', size='50x70', line=''}={}){
  svg=ownLine(svg,line);
  const credit=[weather&&CREDIT_WEATHER, tide&&CREDIT_TIDE, place&&CREDIT_PLACE].filter(Boolean).join(' · ');
  const parts=[caption, credit].filter(Boolean); if(!parts.length) return svg;
  const [vx,vw]=paperBox(size), x=align==='end'?vx+vw-40:375, a=align==='end'?'end':'middle';
  const lines=parts.join(' · ').length>130||align==='end'&&parts.length>1?parts:[parts.join(' · ')];
  const t=lines.map((l,i)=>`<text x="${x}" y="${1013-(lines.length-1-i)*9.5}" text-anchor="${a}" font-family="Inter" font-size="6.5" fill="#8b8f86" fill-opacity="0.75">${esc(l)}</text>`).join('');
  return svg.replace(/<\/svg>\s*$/, t+'</svg>');
}
