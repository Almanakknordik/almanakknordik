// Tilkjøp (Curly 30.11.2026): ramme eller plakatoppheng, valgt i konfiguratoren og sendt til Gelato sammen med plakaten.
// Samme fil brukes i nettleseren (js/tilkjop.js) til valg, forhåndsvisning og pris.
// Priser 30.11.2026 (fra Gelato-prisene i tråden «Skriv Etsy-annonser for nye serier"):
//  - Eikeramme, natur, hvit eller svart (samme pris): plakat med ramme koster 1 199 kr i 30×40 og 1 999 kr i 50×70. Ingen ramme i 70×100.
//  - Treoppheng i natur tre: 100 kr mer enn plakaten (200 kr i 70×100).
//  - Gelato har ingen passepartout, og bare oppheng i natur tre er sett, så andre valg er fjernet.
// NOK og SEK (samme tall), DKK og EUR satt 30.11 (Claude, fra Gelato-kost til DK og DE; margin i rammer-og-tilkjop-2026-11-30.md).
// Gelato-produktkoden per tilkjøp og størrelse settes som miljøvariabel GELATO_UID_<KODE>_<STR>, f.eks. GELATO_UID_EIK_50_70.
export const ADDONS={
  ingen:     {group:'none',   name:'Poster only',            color:null},
  eik:       {group:'frame',  name:'Natural oak frame',      color:'#c9a77c'},
  hvit:      {group:'frame',  name:'White oak frame',        color:'#f3f1ec'},
  svart:     {group:'frame',  name:'Black oak frame',        color:'#1c1c1b'},
  'heng-eik':{group:'hanger', name:'Wooden poster hanger',   color:'#c9a77c'},
};
// Ramme: totalpris for plakat med ramme (hele enheter). Oppheng: tillegg til plakatprisen. null = ikke tilgjengelig / ikke bestemt.
const FRAME_TOTAL={nok:{'30x40':1199,'50x70':1999,'70x100':null}, sek:{'30x40':1199,'50x70':1999,'70x100':null}, dkk:{'30x40':799,'50x70':1299,'70x100':null}, eur:{'30x40':99,'50x70':169,'70x100':null}};
const HANGER_ADD ={nok:{'30x40':100,'50x70':100,'70x100':200},    sek:{'30x40':100,'50x70':100,'70x100':200},    dkk:{'30x40':70,'50x70':70,'70x100':135}, eur:{'30x40':10,'50x70':10,'70x100':19}};
export const available=(key,size)=>key==='ingen'||!(ADDONS[key]?.group==='frame'&&size==='70x100');
// Tilleggsprisen i hele enheter, gitt plakatens egen pris (base). 0 for bare plakat, null når den ikke kan bestilles.
export function addonPrice(cur,key,size,base){
  const A=ADDONS[key]; if(!A) return null; if(A.group==='none') return 0; if(!available(key,size)) return null;
  if(A.group==='frame'){const t=FRAME_TOTAL[cur]?.[size]; return t==null||base==null?null:t-base;}
  return HANGER_ADD[cur]?.[size]??null;
}
export const gelatoAddonEnv=(key,size)=>`GELATO_UID_${key.toUpperCase().replace(/-/g,'_')}_${size.replace('x','_')}`;
// Gelato-produktkoder (fra katalogen 30.11.2026). Ramme: «Premium Wooden Framed Poster» (eik/ask, 20 mm, pleksiglass, klar til å henge).
// Oppheng: «Premium Matte Paper Poster with Hanger», plakat og oppheng i ett produkt (finnes også i white, dark-wood og black).
// Kan brukes som standard når GELATO_UID_* ikke er satt.
const SZ={'30x40':['300x400-mm-12x16-inch','310'],'50x70':['500x700-mm-20x28-inch','510'],'70x100':['700x1000-mm-28x40-inch','710']};
const FRAME_COL={eik:'natural-wood',hvit:'white',svart:'black'};
export function addonUid(key,size){const z=SZ[size]; if(!z||!available(key,size)) return null;
  if(FRAME_COL[key]) return `framed_poster_mounted_premium_${z[0]}_${FRAME_COL[key]}_wood_w20xt20-mm_plexiglass_${z[0]}_200-gsm-80lb-uncoated_4-0_ver`;
  if(key==='heng-eik') return `wall_hanging_poster_${z[1]}-mm_natural-wood_wood_w14xt20-mm_${z[0]}_200-gsm-80lb-uncoated_4-0_ver`;
  return null;}
