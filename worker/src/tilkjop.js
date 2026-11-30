// Tilkjøp (Curly 30.11.2026): ramme eller plakatoppheng, valgt i konfiguratoren og sendt til Gelato sammen med plakaten.
// Samme fil brukes i nettleseren (js/tilkjop.js) til valg, forhåndsvisning og pris.
// PRISENE ER PLASSHOLDERE (null = «pris kommer»). Fylles inn fra Gelato-prisene (tråden «Skriv Etsy-annonser for nye serier»).
// Gelato-produktkoden per tilkjøp og størrelse settes som miljøvariabel GELATO_UID_<KODE>_<STR>, f.eks. GELATO_UID_EIK_PP_50_70.
export const ADDONS={
  ingen:       {group:'none',   name:'Poster only',                 color:null},
  eik:         {group:'frame',  name:'Natural oak frame',           color:'#c9a77c', pp:false},
  'eik-pp':    {group:'frame',  name:'Natural oak frame, mat',      color:'#c9a77c', pp:true},
  hvit:        {group:'frame',  name:'White frame',                 color:'#f3f1ec', pp:false},
  'hvit-pp':   {group:'frame',  name:'White frame, mat',            color:'#f3f1ec', pp:true},
  svart:       {group:'frame',  name:'Black frame',                 color:'#1c1c1b', pp:false},
  'svart-pp':  {group:'frame',  name:'Black frame, mat',            color:'#1c1c1b', pp:true},
  'heng-eik':  {group:'hanger', name:'Oak poster hanger',           color:'#c9a77c'},
  'heng-mork': {group:'hanger', name:'Dark wood poster hanger',     color:'#5b4535'},
  'heng-svart':{group:'hanger', name:'Black poster hanger',         color:'#1c1c1b'},
  'heng-hvit': {group:'hanger', name:'White poster hanger',         color:'#f3f1ec'},
};
// Pris for tilkjøpet i hele enheter per valuta og størrelse. null = ikke klar ennå (kan ikke bestilles, siden viser «price to come»).
const P=null;
export const ADDON_PRICES=Object.fromEntries(['nok','sek','dkk','eur'].map(c=>[c,Object.fromEntries(Object.keys(ADDONS).map(k=>[k,k==='ingen'?{'30x40':0,'50x70':0,'70x100':0}:{'30x40':P,'50x70':P,'70x100':P}]))]));
export const addonPrice=(cur,key,size)=>ADDON_PRICES[cur]?.[key]?.[size]??null;
export const gelatoAddonEnv=(key,size)=>`GELATO_UID_${key.toUpperCase().replace(/-/g,'_')}_${size.replace('x','_')}`;
