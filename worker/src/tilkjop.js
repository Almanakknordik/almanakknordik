// Tilkjøp (Curly 30.11.2026): ramme eller plakatoppheng, valgt i konfiguratoren og sendt til Gelato sammen med plakaten.
// Samme fil brukes i nettleseren (js/tilkjop.js) til valg, forhåndsvisning og pris.
// Priser 30.11.2026 (fra Gelato-prisene i tråden «Skriv Etsy-annonser for nye serier"):
//  - Eikeramme, natur, hvit eller svart (samme pris): plakat med ramme koster 1 199 kr i 30×40 og 1 999 kr i 50×70. Ingen ramme i 70×100.
//  - Treoppheng i natur tre: 100 kr mer enn plakaten (200 kr i 70×100).
//  - Gelato har ingen passepartout, og bare oppheng i natur tre er sett, så andre valg er fjernet.
// Bare NOK og SEK (samme tall) er satt. DKK og EUR er null = «price to come» til de er bestemt.
// Gelato-produktkoden per tilkjøp og størrelse settes som miljøvariabel GELATO_UID_<KODE>_<STR>, f.eks. GELATO_UID_EIK_50_70.
export const ADDONS={
  ingen:     {group:'none',   name:'Poster only',            color:null},
  eik:       {group:'frame',  name:'Natural oak frame',      color:'#c9a77c'},
  hvit:      {group:'frame',  name:'White oak frame',        color:'#f3f1ec'},
  svart:     {group:'frame',  name:'Black oak frame',        color:'#1c1c1b'},
  'heng-eik':{group:'hanger', name:'Wooden poster hanger',   color:'#c9a77c'},
};
// Ramme: totalpris for plakat med ramme (hele enheter). Oppheng: tillegg til plakatprisen. null = ikke tilgjengelig / ikke bestemt.
const FRAME_TOTAL={nok:{'30x40':1199,'50x70':1999,'70x100':null}, sek:{'30x40':1199,'50x70':1999,'70x100':null}, dkk:null, eur:null};
const HANGER_ADD ={nok:{'30x40':100,'50x70':100,'70x100':200},    sek:{'30x40':100,'50x70':100,'70x100':200},    dkk:null, eur:null};
export const available=(key,size)=>key==='ingen'||!(ADDONS[key]?.group==='frame'&&size==='70x100');
// Tilleggsprisen i hele enheter, gitt plakatens egen pris (base). 0 for bare plakat, null når den ikke kan bestilles.
export function addonPrice(cur,key,size,base){
  const A=ADDONS[key]; if(!A) return null; if(A.group==='none') return 0; if(!available(key,size)) return null;
  if(A.group==='frame'){const t=FRAME_TOTAL[cur]?.[size]; return t==null||base==null?null:t-base;}
  return HANGER_ADD[cur]?.[size]??null;
}
export const gelatoAddonEnv=(key,size)=>`GELATO_UID_${key.toUpperCase().replace(/-/g,'_')}_${size.replace('x','_')}`;
