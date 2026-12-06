// Cloudflare Worker: «Ditt år» fra bestilling til trykk, uten manuelt arbeid.
// POST /checkout        -> lager Stripe Checkout og returnerer betalingslenke
// POST /stripe-webhook  -> etter betaling: tegn plakat, lagre i R2, send ordre til Gelato
// GET  /files/<key>     -> serverer trykkfilen til Gelato
// GET  /gavekort?s=<Stripe-økt> -> gavekortet giveren nettopp kjøpte (kode og tekst), til /gift/-siden
// GET  /gavekort?code=<kode>    -> om koden finnes og er ubrukt, og hvilken plakat den gjelder
// Gavekort (2.12.2026): kjøpes i konfiguratoren («They design it»). Etter betaling lagres koden i R2 (gavekort/<kode>.json),
// ingen trykk. Mottakeren designer plakaten med ?gave=<kode>; utsjekken får da 100 % rabatt og koden merkes brukt etter betaling.
// «Look up»-kortet: legges i pakken med personlige plakater når GELATO_UID_SEOPP (A6-kort) er satt.
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import wasm from '@resvg/resvg-wasm/index_bg.wasm';
import jostL from '../fonts/Jost-Light.ttf';
import jostR from '../fonts/Jost-Regular.ttf';
import interR from '../fonts/Inter-Regular.ttf';
import interM from '../fonts/Inter-Medium.ttf';
import corR from '../fonts/CormorantGaramond-Regular.ttf';   // «Romantic»-layouten (5.12.2026, OFL)
import corI from '../fonts/CormorantGaramond-Italic.ttf';
import { regnOgSol, solensBuer } from './render.js';
import { geocode, timeZoneAt, yearOfWeather, nightWeather, windHours, dayMeanTemp } from './weather.js';
import { withCredit, LINE_MAX } from './brand.js';
import { vindblomst, hoursToH } from './vindblomst.js';
import { natten } from './natten.js';
import { dagen, ANLEDNINGER, FARGER } from './dagen.js';
import { fullmaaner, SCHEMES } from './fullmaaner.js';
import { caption } from './captions.js';
import { giftCard, newCode, cleanCode, GIFT_NAMES, GIFT_SLUG } from './gavekort.js';
import { seOppCard } from './seopp.js';
import { ADDONS, addonPrice, gelatoAddonEnv, addonUid } from './tilkjop.js';
import { solspiral, lyskart, tidevann, snokrystall, nearestHarbour, NM_FARGER } from './naturmatte.js';
import { FORM, formVal } from './formspec.js';
import { layout, OPPSETT, margVal } from './layout.js';   // «Layout»-steget (5.12.2026)
import { bolger, STILER as BOLGE_STILER } from './bolger.js';
import { lysbaner, MOTIVER as LB_MOTIVER, MOTIV_NAVN as LB_NAVN } from './lysbaner.js';   // «Lanes of Light» (5.12.2026, skjult side lanes-of-light)
import { PLACES as LB_PLACES } from './lysbaner-steder.js';   // «Where Two Waves Meet» (5.12.2026, skjult side two-waves)
import { halo, haloInfo, MOTIVER as HALO_MOTIVER, MOTIV_NAVN as HALO_NAVN } from './halo.js';   // «Your Halo» (6.12.2026, skjult side halo)
import { naturfarger, bjorkData, nordlysData, MOTIVER as NF_MOTIVER, MOTIV_NAVN as NF_NAVN } from './naturfarger.js';   // «Colours of Your Sky» (6.12.2026, skjult side sky-colours)
const NM=['solspiral','lyskart','tidevann','snokrystall'];   // «Naturens matematikk», personlige (30.11.2026)
const NM_SLUG={solspiral:'sun-spiral',lyskart:'light-map',tidevann:'tide-ring',snokrystall:'snow-crystal'};
const NM_NAME={solspiral:'Sun Spiral',lyskart:'Light Map',tidevann:'Tide Ring',snokrystall:'Snow Crystal'};

const PRODUCTS = {               // tier: s = 30×40, m = 50×70 Regn og sol / Solens buer, l = 50×70 personlige, xl = 70×100
  'regnogsol-30x40': { pattern:'regnogsol', size:'30x40', tier:'s' },
  'regnogsol-50x70': { pattern:'regnogsol', size:'50x70', tier:'m' },
  'solensbuer-30x40':{ pattern:'solensbuer', size:'30x40', tier:'s' },
  'solensbuer-50x70':{ pattern:'solensbuer', size:'50x70', tier:'m' },
  'natten-30x40':    { pattern:'natten', size:'30x40', tier:'s' },
  'natten-50x70':    { pattern:'natten', size:'50x70', tier:'l' },
  'dagen-30x40':     { pattern:'dagen', size:'30x40', tier:'s' },   // «Dagen vi giftet oss» m.fl.
  'dagen-50x70':     { pattern:'dagen', size:'50x70', tier:'l' },
  'fullmaaner-30x40':{ pattern:'fullmaaner', size:'30x40', tier:'s' },  // almanakknordik.com/full-moons/
  'fullmaaner-50x70':{ pattern:'fullmaaner', size:'50x70', tier:'l' },
  'vindblomst-30x40':{ pattern:'vindblomst', size:'30x40', tier:'s' },  // almanakknordik.com/wind-flower/
  'vindblomst-50x70':{ pattern:'vindblomst', size:'50x70', tier:'l' },
  'regnogsol-70x100': { pattern:'regnogsol', size:'70x100', tier:'xl' },
  'solensbuer-70x100':{ pattern:'solensbuer', size:'70x100', tier:'xl' },
  'natten-70x100':    { pattern:'natten', size:'70x100', tier:'xl' },
  'dagen-70x100':     { pattern:'dagen', size:'70x100', tier:'xl' },
  'fullmaaner-70x100':{ pattern:'fullmaaner', size:'70x100', tier:'xl' },
  'vindblomst-70x100':{ pattern:'vindblomst', size:'70x100', tier:'xl' },
  'lysbaner-30x40':{ pattern:'lysbaner', size:'30x40', tier:'s' }, 'lysbaner-50x70':{ pattern:'lysbaner', size:'50x70', tier:'l' }, 'lysbaner-70x100':{ pattern:'lysbaner', size:'70x100', tier:'xl' },
  'naturfarger-30x40':{ pattern:'naturfarger', size:'30x40', tier:'s' }, 'naturfarger-50x70':{ pattern:'naturfarger', size:'50x70', tier:'l' }, 'naturfarger-70x100':{ pattern:'naturfarger', size:'70x100', tier:'xl' },
  'halo-30x40':{ pattern:'halo', size:'30x40', tier:'s' }, 'halo-50x70':{ pattern:'halo', size:'50x70', tier:'l' }, 'halo-70x100':{ pattern:'halo', size:'70x100', tier:'xl' },
  'bolger-30x40':{ pattern:'bolger', size:'30x40', tier:'s' }, 'bolger-50x70':{ pattern:'bolger', size:'50x70', tier:'l' }, 'bolger-70x100':{ pattern:'bolger', size:'70x100', tier:'xl' },
  ...Object.fromEntries(['solspiral','lyskart','tidevann','snokrystall'].flatMap(p=>[['30x40','s'],['50x70',p==='tidevann'?'m':'l'],['70x100','xl']].map(([size,tier])=>[`${p}-${size}`,{pattern:p,size,tier}]))),
};
// Priser i minste enhet (øre/cent), med mva. Godkjent 29.11.2026. Gelato faktureres i NOK uansett.
export const PRICES = {
  // xl = 70×100 (749 kr inkl. frakt, foreslått 29.11.2026)
  nok:{s:44900, m:54900, l:64900, xl:74900},
  sek:{s:44900, m:54900, l:64900, xl:74900},
  dkk:{s:29900, m:36900, l:42900, xl:49900},
  eur:{s:3900,  m:4900,  l:5900,  xl:6500},
};
const EURO=['FI','DE','NL','AT','BE','FR','IE','IT','ES','PT','LU','EE','LV','LT'];
export const currencyFor=c=>c==='SE'?'sek':c==='DK'?'dkk':EURO.includes(c)?'eur':'nok';
export const priceOf=(product,cur)=>{const p=PRODUCTS[product]; return p&&PRICES[cur]?PRICES[cur][p.tier]:null;};
let ready;
const cors={'Access-Control-Allow-Origin':'https://almanakknordik.com','Access-Control-Allow-Headers':'content-type'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json',...cors}});

export default {
  async fetch(req, env, ctx){
    const u=new URL(req.url);
    if(req.method==='OPTIONS') return new Response(null,{headers:cors});
    if(req.method==='GET'&&u.pathname==='/pris'){   // valuta etter besøkerens land (Cloudflare), og alle priser
      const cur=PRICES[u.searchParams.get('valuta')]?u.searchParams.get('valuta'):currencyFor(req.cf?.country);
      return json({currency:cur, country:req.cf?.country||null, prices:PRICES});
    }
    if(req.method==='POST'&&u.pathname==='/checkout') return checkout(req,env);
    if(req.method==='POST'&&u.pathname==='/stripe-webhook') return webhook(req,env,ctx);
    if(req.method==='GET'&&u.pathname==='/gavekort') return giftLookup(u,env);
    if(req.method==='GET'&&u.pathname.startsWith('/files/')){
      const obj=await env.FILES.get(u.pathname.slice(7)); if(!obj) return new Response('Not found',{status:404});
      return new Response(obj.body,{headers:{'content-type':'image/png'}});
    }
    return new Response('Almanakk Nordik',{status:404});
  }
};

async function checkout(req, env){
  const b=await req.json(); const prod=PRODUCTS[b.product];
  const sprak=['en','no','sv','da'].includes(b.sprak)?b.sprak:'en';   // språk på personlige plakater
  const year=parseInt(b.year,10);
  const now=new Date().getUTCFullYear();
  if(!prod) return json({error:'Ukjent produkt'},400);
  let cur=PRICES[b.currency]?b.currency:currencyFor(req.cf?.country);
  if(b.gavekort&&typeof b.gavekort==='object') return buyGiftCard(b,prod,cur,env);
  let gave=null;
  if(b.gave){ gave=await readGift(env,cleanCode(b.gave));
    if(!gave) return json({error:'Fant ikke gavekortet'},400);
    if(gave.used) return json({error:'Gavekortet er allerede brukt'},400);
    if(gave.product!==b.product||(gave.tilkjop||'ingen')!==(b.tilkjop||'ingen')) return json({error:'Gavekortet gjelder en annen plakat, størrelse eller ramme'},400);
    cur=gave.currency; }
  let extra={}, title;
  if(prod.pattern==='natten'){
    const date=String(b.date||''), t=Date.parse(date+'T00:00:00Z');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!(t>=Date.UTC(1940,0,1)&&t<=Date.now()-7*864e5)) return json({error:'Velg en dato fra 1940 og til for en uke siden'},400);
    const hour=b.hour===''||b.hour==null?'':parseInt(b.hour,10); if(hour!==''&&!(hour>=0&&hour<=23)) return json({error:'Ugyldig klokkeslett'},400);
    const navn=String(b.navn||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40);
    extra={'metadata[date]':date,'metadata[hour]':String(hour),'metadata[navn]':navn,'metadata[sprak]':sprak};
  } else if(prod.pattern==='dagen'){
    const date=String(b.date||''), t=Date.parse(date+'T00:00:00Z'), now2=new Date().getUTCFullYear();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!(t>=Date.UTC(1900,0,1)&&t<=Date.UTC(now2+3,11,31))) return json({error:'Velg en dato fra 1900 til tre år fram'},400);
    const anl=ANLEDNINGER[b.anledning]?b.anledning:'bryllup';
    const [hh,mm]=String(b.time||'').split(':'), hour=hh===''||hh==null?'':parseInt(hh,10), minute=parseInt(mm||'0',10)||0;
    if(hour!==''&&!(hour>=0&&hour<=23&&minute>=0&&minute<=59)) return json({error:'Ugyldig klokkeslett'},400);
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
    const tittel=clean(b.tittel,32); if(anl==='egen'&&!tittel) return json({error:'Skriv en tittel'},400);
    extra={'metadata[date]':date,'metadata[hour]':String(hour),'metadata[minute]':String(minute),'metadata[navn]':clean(b.navn,40),
           'metadata[anledning]':anl,'metadata[sprak]':sprak,'metadata[tittel]':tittel,'metadata[farge]':FARGER[b.farge]?b.farge:'grafitt','metadata[coords]':b.coords===false?'0':''};
  } else if(prod.pattern==='vindblomst'){
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
    const version=b.version==='day'?'day':'year', style=['1','2','5'].includes(String(b.style))?String(b.style):'1';
    if(version==='year'&&!(year>=1950&&year<now)) return json({error:'Velg et år som er over'},400);
    const date=String(b.date||''), t=Date.parse(date+'T00:00:00Z');
    if(version==='day'&&!(/^\d{4}-\d{2}-\d{2}$/.test(date)&&t>=Date.UTC(1950,0,1)&&t<=Date.now()-6*864e5)) return json({error:'Velg en dato fra 1950 og til for en uke siden'},400);
    extra={'metadata[version]':version,'metadata[style]':style,'metadata[date]':version==='day'?date:'',
           'metadata[tittel]':version==='day'?clean(b.title,28):'','metadata[storm]':b.storm?'1':'','metadata[coords]':b.coords===false?'0':''};
  } else if(NM.includes(prod.pattern)){
    const date=String(b.date||''), t=Date.parse(date+'T00:00:00Z'), clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
    const lo=prod.pattern==='snokrystall'?Date.UTC(1940,0,1):Date.UTC(1900,0,1), hi=prod.pattern==='snokrystall'?Date.now()-7*864e5:prod.pattern==='tidevann'?Date.UTC(now+10,11,31):Date.UTC(now+5,11,31);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!(t>=lo&&t<=hi)) return json({error:prod.pattern==='snokrystall'?'Velg en dato fra 1940 og til for en uke siden':'Ugyldig dato'},400);
    const [hh,mm]=String(b.time||'').split(':'), hour=hh===''||hh==null?'':parseInt(hh,10), minute=parseInt(mm||'0',10)||0;
    if(hour!==''&&!(hour>=0&&hour<=23&&minute>=0&&minute<=59)) return json({error:'Ugyldig klokkeslett'},400);
    if(prod.pattern==='tidevann'&&!nearestHarbour(Number(b.lat),Number(b.lon))) return json({error:'Tidevann finnes bare for norske havner'},400);
    extra={'metadata[date]':date,'metadata[hour]':prod.pattern==='lyskart'?String(hour):'','metadata[minute]':String(minute),'metadata[navn]':clean(b.navn,40),'metadata[sprak]':sprak,
           'metadata[farge]':NM_FARGER[b.farge]?b.farge:(prod.pattern==='tidevann'?'natt':'grafitt'),'metadata[coords]':b.coords===false?'0':'',
           'metadata[f1]':String(formVal(prod.pattern,'f1',b.f1)),'metadata[f2]':String(formVal(prod.pattern,'f2',b.f2))};   // «Shape it»-bryterne (5.12.2026)
  } else if(prod.pattern==='bolger'){
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n), okd=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Date.parse(d+'T00:00:00Z')>=Date.UTC(1900,0,1)&&Date.parse(d+'T00:00:00Z')<=Date.UTC(now+5,11,31);
    const d1=String(b.dato1||''), d2=String(b.dato2||''), date=String(b.date||'');
    if(!okd(d1)||!okd(d2)||!okd(date)) return json({error:'Ugyldig dato'},400);
    const num=(v,lo,hi,def)=>{const x=Number(v); return Number.isFinite(x)?String(Math.min(hi,Math.max(lo,x))):String(def);};
    extra={'metadata[navn1]':clean(b.navn1,18),'metadata[navn2]':clean(b.navn2,18),'metadata[dato1]':d1,'metadata[dato2]':d2,'metadata[date]':date,'metadata[sprak]':sprak,
           'metadata[L]':num(b.L,5,16,9),'metadata[S]':num(b.S,10,150,70),'metadata[R]':num(b.R,0,100,40),'metadata[variant]':String(parseInt(b.variant,10)||1),
           'metadata[stil]':BOLGE_STILER.includes(b.stil)?b.stil:'strek','metadata[farge]':b.farge==='sh'?'sh':'papir','metadata[coords]':b.coords===false?'0':''};
  } else if(prod.pattern==='lysbaner'){
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n), okd=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Date.parse(d+'T00:00:00Z')>=Date.UTC(1900,0,1)&&Date.parse(d+'T00:00:00Z')<=Date.UTC(now+5,11,31);
    const motiv=LB_MOTIVER.includes(b.motiv)?b.motiv:'moons', born=String(b.born||''), date=String(b.date||''), yr=parseInt(b.year,10), until=parseInt(b.until,10);
    if(motiv==='moons'&&(!okd(born)||!(until>=+born.slice(0,4)&&until<=now+5))) return json({error:'Ugyldig dato'},400);
    if(motiv==='two'&&(!okd(date)||!LB_PLACES.some(p=>p[0]===b.place2))) return json({error:'Ugyldig dato eller sted'},400);
    if((motiv==='disc'||motiv==='field')&&!(yr>=1900&&yr<=now+10)) return json({error:'Ugyldig år'},400);
    extra={'metadata[motiv]':motiv,'metadata[uttrykk]':b.uttrykk==='papir'?'papir':'natt','metadata[farge]':b.farge==='entone'?'entone':'fjord','metadata[navn]':clean(b.navn,40),'metadata[sprak]':sprak,
           'metadata[born]':motiv==='moons'?born:'','metadata[until]':motiv==='moons'?String(until):'','metadata[date]':motiv==='two'?date:'','metadata[place2]':motiv==='two'?b.place2:'',
           'metadata[year]':motiv==='disc'||motiv==='field'?String(yr):'','metadata[coords]':b.coords===false?'0':''};
  } else if(prod.pattern==='naturfarger'){
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n), date=String(b.date||''), motiv=NF_MOTIVER.includes(b.motiv)?b.motiv:'maane', until=parseInt(b.until,10), time=String(b.time||'12:00');
    if(!(/^\d{4}-\d{2}-\d{2}$/.test(date)&&Date.parse(date+'T00:00:00Z')>=Date.UTC(1940,0,1)&&Date.parse(date+'T00:00:00Z')<=Date.UTC(now+5,11,31))) return json({error:'Ugyldig dato'},400);
    if(motiv==='himmel'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return json({error:'Ugyldig klokkeslett'},400);
    if(motiv==='bjork'&&!(until>+date.slice(0,4)&&until<=now)) return json({error:'Ugyldig år'},400);
    if(motiv==='nordlys'&&!(await fetch(`https://almanakknordik.com/data/kp/${date.slice(0,4)}.txt`,{method:'HEAD'})).ok) return json({error:'Nordlysdata finnes ikke for det året ennå'},400);
    extra={'metadata[motiv]':motiv,'metadata[uttrykk]':b.uttrykk==='papir'?'papir':'natt','metadata[navn]':clean(b.navn,40),'metadata[date]':date,'metadata[time]':motiv==='himmel'?time:'',
           'metadata[until]':motiv==='bjork'?String(until):'','metadata[sprak]':sprak,'metadata[coords]':b.coords===false?'0':''};
  } else if(prod.pattern==='halo'){
    const clean=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n), date=String(b.date||''), time=String(b.time||'');
    if(!(/^\d{4}-\d{2}-\d{2}$/.test(date)&&Date.parse(date+'T00:00:00Z')>=Date.UTC(1900,0,1)&&Date.parse(date+'T00:00:00Z')<=Date.UTC(now+5,11,31))) return json({error:'Ugyldig dato'},400);
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return json({error:'Ugyldig klokkeslett'},400);
    const motiv=HALO_MOTIVER.includes(b.motiv)?b.motiv:'en', okT=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t||'')), date2=String(b.date2||'');
    if(motiv==='tre'&&!okT(b.time2)) return json({error:'Ugyldig klokkeslett'},400);
    if(motiv==='to'&&(!/^\d{4}-\d{2}-\d{2}$/.test(date2)||!LB_PLACES.some(p=>p[0]===b.place2))) return json({error:'Ugyldig dato eller sted'},400);
    extra={'metadata[motiv]':motiv,'metadata[kilde]':motiv==='fullmaaner'?'maane':['maaneder','timer'].includes(motiv)?'sol':(b.kilde==='maane'?'maane':'sol'),'metadata[uttrykk]':b.uttrykk==='natt'?'natt':'papir','metadata[farge]':['fjord','entone'].includes(b.farge)?b.farge:'spekter',
           'metadata[navn]':clean(b.navn,40),'metadata[date]':date,'metadata[time]':time,'metadata[sprak]':sprak,'metadata[coords]':b.coords===false?'0':'',
           'metadata[time2]':okT(b.time2)?b.time2:'','metadata[time3]':okT(b.time3)?b.time3:'','metadata[merker]':clean(b.merker,80),'metadata[date2]':motiv==='to'?date2:'','metadata[place2]':motiv==='to'?b.place2:''};
  } else if(prod.pattern==='regnogsol'&&!(year>=1950&&year<now)) return json({error:'Velg et år som er over'},400);
  else if(prod.pattern==='solensbuer'&&!(year>=1950&&year<=now+5)) return json({error:'Ugyldig år'},400);
  else if(prod.pattern==='fullmaaner'){ if(!(year>=1900&&year<=now+10)) return json({error:'Ugyldig år'},400); extra={'metadata[farge]':SCHEMES[b.farge]?b.farge:'grafitt'}; }
  if(['natten','solensbuer','fullmaaner'].includes(prod.pattern)) extra['metadata[coords]']=b.coords===false?'0':'';
  const la=Number(b.lat), lo=Number(b.lon), nm=String(b.place||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,60);   // vindblomst: kundens eget navn på plakaten
  const p=['vindblomst','dagen','natten','solensbuer','fullmaaner','bolger','lysbaner','halo','naturfarger',...NM].includes(prod.pattern)&&nm&&Number.isFinite(la)&&Number.isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180
    ? {name:nm, lat:la, lon:lo} : await geocode(String(b.place||'').slice(0,80));
  if(!p) return json({error:'Fant ikke stedet'},400);
  const okTz=z=>{try{new Intl.DateTimeFormat('en',{timeZone:z});return true;}catch(_){return false;}};
  // Tidssonen kom før fra Open-Meteo; nå fra geokoderen, nettleseren eller et oppslag på punktet.
  if(['dagen','fullmaaner','natten','vindblomst','lysbaner','halo','naturfarger',...NM].includes(prod.pattern)) extra['metadata[tz]']=p.timezone||(typeof b.tz==='string'&&b.tz.length<60&&okTz(b.tz)?b.tz:await timeZoneAt(p.lat,p.lon));
  if(prod.pattern==='halo'&&extra['metadata[motiv]']==='en'&&!haloInfo({date:extra['metadata[date]'],time:extra['metadata[time]'],lat:p.lat,lon:p.lon,tz:extra['metadata[tz]'],kilde:extra['metadata[kilde]']}).up) return json({error:'Solen eller månen er under horisonten da'},400);
  if(prod.pattern==='naturfarger'&&extra['metadata[motiv]']==='bjork'&&!(await vaerSlug(p.lat,p.lon))) return json({error:'Bjørkeringer finnes bare for byene i listen'},400);
  if(p.source==='osm') extra['metadata[osm]']='1';
  if(FORM[prod.pattern]&&!NM.includes(prod.pattern)){ extra['metadata[f1]']=String(formVal(prod.pattern,'f1',b.f1)); extra['metadata[f2]']=String(formVal(prod.pattern,'f2',b.f2)); }   // «Shape it» (5.12.2026)
  if(prod.pattern!=='vindblomst'&&prod.pattern!=='regnogsol'){ if(OPPSETT.includes(b.lay)&&b.lay!=='classic') extra['metadata[lay]']=b.lay;
    const mg=margVal(b.marg); if(mg!==1) extra['metadata[marg]']=String(mg); }   // «Layout» (5.12.2026)
  if(b.forklaring===false) extra['metadata[forklaring]']='0';   // forklaringslinjen er på som standard
  const linje=String(b.linje||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,LINE_MAX); if(linje) extra['metadata[linje]']=linje;   // kundens egen linje (2.12.2026)
  const addon=ADDONS[b.tilkjop]&&b.tilkjop!=='ingen'?b.tilkjop:'';
  if(addon){ if(addonPrice(cur,addon,prod.size,PRICES[cur][prod.tier]/100)==null||!(env[gelatoAddonEnv(addon,prod.size)]||addonUid(addon,prod.size))) return json({error:'Dette tilkjøpet kan ikke bestilles ennå'},400); extra['metadata[tilkjop]']=addon; }
  const wf=extra['metadata[version]']==='day' ? (extra['metadata[storm]']?`Storm ${extra['metadata[tittel]']}`:(extra['metadata[tittel]']||p.name))+` · ${p.name} ${extra['metadata[date]']}` : `${p.name} ${year}`;
  title = prod.pattern==='naturfarger' ? `Colours of Your Sky · ${NF_NAVN[extra['metadata[motiv]']]} · ${extra['metadata[navn]']||p.name} ${extra['metadata[date]']}` : prod.pattern==='halo' ? `Your Halo · ${HALO_NAVN[extra['metadata[motiv]']]} · ${extra['metadata[navn]']||p.name} ${extra['metadata[date]']}` : prod.pattern==='lysbaner' ? `Lanes of Light · ${LB_NAVN[extra['metadata[motiv]']]} · ${extra['metadata[navn]']||p.name}` : prod.pattern==='bolger' ? `Where Two Waves Meet · ${[extra['metadata[navn1]'],extra['metadata[navn2]']].filter(Boolean).join(' & ')||p.name} ${extra['metadata[date]']} · No. ${extra['metadata[variant]']}` : NM.includes(prod.pattern) ? `${NM_NAME[prod.pattern]} · ${extra['metadata[navn]']||p.name} ${extra['metadata[date]']}` : prod.pattern==='vindblomst' ? `Wind Flower · ${wf}` : prod.pattern==='fullmaaner' ? `Full Moons · ${p.name} ${year}` : prod.pattern==='dagen' ? `${extra['metadata[tittel]']||ANLEDNINGER[extra['metadata[anledning]']].tittel} · ${p.name} ${extra['metadata[date]']}`
        : prod.pattern==='natten' ? `Natten du ble født · ${p.name} ${extra['metadata[date]']}` : `${prod.pattern==='regnogsol'?'Regn og sol':'Solens buer'} · ${p.name} ${year}`;
  const f=new URLSearchParams({
    mode:'payment', success_url:'https://almanakknordik.com/?takk=1', cancel_url:prod.pattern==='naturfarger'?'https://almanakknordik.com/sky-colours/':prod.pattern==='halo'?'https://almanakknordik.com/halo/':prod.pattern==='lysbaner'?'https://almanakknordik.com/lanes-of-light/':prod.pattern==='bolger'?'https://almanakknordik.com/two-waves/':NM.includes(prod.pattern)?`https://almanakknordik.com/${NM_SLUG[prod.pattern]}/`:prod.pattern==='vindblomst'?'https://almanakknordik.com/wind-flower/':prod.pattern==='dagen'?'https://almanakknordik.com/the-day/':prod.pattern==='natten'?'https://almanakknordik.com/the-night/':prod.pattern==='fullmaaner'?'https://almanakknordik.com/full-moons/':prod.pattern==='solensbuer'?'https://almanakknordik.com/solens-buer/#make':'https://almanakknordik.com/#yours',
    'line_items[0][quantity]':'1',
    'line_items[0][price_data][currency]':cur,
    'line_items[0][price_data][unit_amount]':String(PRICES[cur][prod.tier]),
    'line_items[0][price_data][product_data][name]':`${title} · ${prod.size} cm`,
    ...(addon?{'line_items[1][quantity]':'1','line_items[1][price_data][currency]':cur,'line_items[1][price_data][unit_amount]':String(addonPrice(cur,addon,prod.size,PRICES[cur][prod.tier]/100)*100),
      'line_items[1][price_data][product_data][name]':`${ADDONS[addon].name} · ${prod.size} cm`}:{}),
    'shipping_address_collection[allowed_countries][0]':'NO','shipping_address_collection[allowed_countries][1]':'SE',
    'shipping_address_collection[allowed_countries][2]':'DK','shipping_address_collection[allowed_countries][3]':'FI',
    'shipping_address_collection[allowed_countries][4]':'DE','shipping_address_collection[allowed_countries][5]':'NL',
    'phone_number_collection[enabled]':'true',
    'metadata[product]':b.product,'metadata[currency]':cur,'metadata[year]':String(year),'metadata[name]':p.name,
    'metadata[lat]':String(p.lat),'metadata[lon]':String(p.lon), ...extra,
  });
  if(gave){   // betalt med gavekort: engangsrabatt på hele beløpet, frakt er alltid med i prisen
    const total=PRICES[cur][prod.tier]+(addon?addonPrice(cur,addon,prod.size,PRICES[cur][prod.tier]/100)*100:0);
    const c=await stripe(env,'coupons',{amount_off:String(total),currency:cur,duration:'once',max_redemptions:'1',name:`Gift card ${gave.code}`});
    if(!c.id) return json({error:'Gavekortet kunne ikke brukes nå'},502);
    f.set('discounts[0][coupon]',c.id); f.set('metadata[gave]',gave.code);
  }
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`,'content-type':'application/x-www-form-urlencoded'},body:f});
  const s=await r.json(); if(!r.ok) return json({error:'Betaling kunne ikke startes'},502);
  return json({url:s.url});
}

async function stripe(env, path, params){
  const r=await fetch(`https://api.stripe.com/v1/${path}`,{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)});
  return r.json();
}
const readGift=async(env,code)=>{ if(!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return null; const o=await env.FILES.get(`gavekort/${code}.json`); return o?JSON.parse(await o.text()):null; };
const cleanText=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);

// Gavekort: samme pris som plakaten (og rammen), ingen leveringsadresse. Etter betaling: /gift/?s=<økt> viser kortet med koden.
async function buyGiftCard(b, prod, cur, env){
  const addon=ADDONS[b.tilkjop]&&b.tilkjop!=='ingen'?b.tilkjop:'';
  const addonP=addon?addonPrice(cur,addon,prod.size,PRICES[cur][prod.tier]/100):0; if(addonP==null) return json({error:'Dette tilkjøpet kan ikke bestilles ennå'},400);
  const g=b.gavekort, name=`Gift card · ${GIFT_NAMES[prod.pattern]||'Poster'} · ${prod.size} cm${addon?' · '+ADDONS[addon].name:''}`;
  const f=new URLSearchParams({mode:'payment', success_url:'https://almanakknordik.com/gift/?s={CHECKOUT_SESSION_ID}', cancel_url:`https://almanakknordik.com/${GIFT_SLUG[prod.pattern]||''}/`,
    'line_items[0][quantity]':'1','line_items[0][price_data][currency]':cur,'line_items[0][price_data][unit_amount]':String(PRICES[cur][prod.tier]+addonP*100),
    'line_items[0][price_data][product_data][name]':name,
    'metadata[gavekort]':'1','metadata[product]':b.product,'metadata[currency]':cur,'metadata[tilkjop]':addon,
    'metadata[til]':cleanText(g.til,30),'metadata[fra]':cleanText(g.fra,30),'metadata[hilsen]':cleanText(g.hilsen,160)});
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`,'content-type':'application/x-www-form-urlencoded'},body:f});
  const s=await r.json(); if(!r.ok) return json({error:'Betaling kunne ikke startes'},502);
  return json({url:s.url});
}
async function issueGift(s, env){
  if(await env.FILES.get(`gavekort-okt/${s.id}`)) return;   // Stripe kan sende samme hendelse flere ganger
  const m=s.metadata; let code; do{ code=newCode(); }while(await env.FILES.get(`gavekort/${code}.json`));
  const g={code, product:m.product, tilkjop:m.tilkjop||'ingen', currency:m.currency, til:m.til||'', fra:m.fra||'', hilsen:m.hilsen||'', session:s.id, email:s.customer_details?.email||'', created:new Date().toISOString(), used:false};
  await env.FILES.put(`gavekort/${code}.json`, JSON.stringify(g)); await env.FILES.put(`gavekort-okt/${s.id}`, code);
}
async function giftLookup(u, env){
  const sid=u.searchParams.get('s');
  if(sid){ if(!/^cs_[A-Za-z0-9_]+$/.test(sid)) return json({error:'Ugyldig'},400);
    const o=await env.FILES.get(`gavekort-okt/${sid}`); if(!o) return json({pending:true});   // webhooken kan komme noen sekunder etter
    const g=await readGift(env,await o.text()); const p=PRODUCTS[g.product];
    return json({code:g.code, til:g.til, fra:g.fra, hilsen:g.hilsen, product:p.pattern, size:p.size, tilkjop:g.tilkjop, frame:g.tilkjop!=='ingen'?ADDONS[g.tilkjop].name:'', slug:GIFT_SLUG[p.pattern]}); }
  const g=await readGift(env,cleanCode(u.searchParams.get('code'))); if(!g) return json({ok:false});
  const p=PRODUCTS[g.product];
  return json({ok:!g.used, used:!!g.used, code:g.code, product:p.pattern, size:p.size, tilkjop:g.tilkjop, slug:GIFT_SLUG[p.pattern], til:g.til});
}

async function verifyStripe(body, header, secret){
  const parts=Object.fromEntries(header.split(',').map(kv=>kv.split('=')));
  if(!parts.t||!parts.v1||Math.abs(Date.now()/1000-Number(parts.t))>300) return false;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${parts.t}.${body}`));
  const hex=[...new Uint8Array(sig)].map(x=>x.toString(16).padStart(2,'0')).join('');
  return hex===parts.v1;
}

async function webhook(req, env, ctx){
  const body=await req.text();
  if(!await verifyStripe(body, req.headers.get('stripe-signature')||'', env.STRIPE_WEBHOOK_SECRET)) return new Response('bad sig',{status:400});
  const ev=JSON.parse(body); if(ev.type!=='checkout.session.completed') return new Response('ok');
  ctx.waitUntil(fulfil(ev.data.object, env));
  return new Response('ok');
}

async function fulfil(s, env){
  if(s.metadata.gavekort==='1') return issueGift(s, env);
  const m=s.metadata, prod=PRODUCTS[m.product], lat=Number(m.lat), lon=Number(m.lon), year=Number(m.year);
  if(m.gave){ const g=await readGift(env,m.gave); if(g){ g.used=true; g.usedBy=s.id; g.usedAt=new Date().toISOString(); await env.FILES.put(`gavekort/${g.code}.json`,JSON.stringify(g)); } }
  const hour = m.hour===''||m.hour==null ? null : Number(m.hour);
  const nmTemp = prod.pattern==='snokrystall' ? await dayMeanTemp(lat,lon,m.date,m.tz||'Europe/Oslo') : null;
  const nmArgs={navn:m.navn||'', place:m.name, lat, lon, date:m.date, tz:m.tz||'Europe/Oslo', farge:m.farge, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size, f1:m.f1, f2:m.f2};
  const lb2=prod.pattern==='lysbaner'&&m.place2?LB_PLACES.find(p=>p[0]===m.place2):null;
  const nfAar=prod.pattern==='naturfarger'&&m.motiv==='bjork' ? await bjorkData(await vaerSlug(lat,lon),+m.date.slice(0,4),+m.until,vaerBin) : null;
  const hp2=prod.pattern==='halo'&&m.place2?LB_PLACES.find(p=>p[0]===m.place2):null;
  const nfKp=prod.pattern==='naturfarger'&&m.motiv==='nordlys' ? await nordlysData(+m.date.slice(0,4),async y=>{const r=await fetch(`https://almanakknordik.com/data/kp/${y}.txt`); if(!r.ok) throw new Error('nodata'); return r.text();}) : null;
  const svg = prod.pattern==='naturfarger' ? naturfarger({motiv:m.motiv, navn:m.navn||'', place:m.name, lat, lon, tz:m.tz||'Europe/Oslo', date:m.date, time:m.time||'12:00', uttrykk:m.uttrykk, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size, aar:nfAar, kp:nfKp})
    : prod.pattern==='halo' ? halo({motiv:m.motiv||'en', time2:m.time2||'', time3:m.time3||'', merker:m.merker||'', date2:m.date2||'', place2:hp2?{name:hp2[0],lat:hp2[1],lon:hp2[2],tz:hp2[3]}:null, navn:m.navn||'', place:m.name, lat, lon, tz:m.tz||'Europe/Oslo', date:m.date, time:m.time, kilde:m.kilde, uttrykk:m.uttrykk, farge:m.farge, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size, f1:m.f1, f2:m.f2})
    : prod.pattern==='lysbaner' ? await lysbaner({motiv:m.motiv, uttrykk:m.uttrykk, farge:m.farge, navn:m.navn||'', place:m.name, lat, lon, tz:m.tz||'Europe/Oslo', born:m.born, until:m.until, date:m.date, year:m.year,
                                                    place2:lb2?{name:lb2[0],lat:lb2[1],lon:lb2[2],tz:lb2[3]}:null, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size})
    : prod.pattern==='bolger' ? await bolger({navn1:m.navn1||'', navn2:m.navn2||'', dato1:m.dato1, dato2:m.dato2, place:m.name, lat, lon, date:m.date, L:m.L, S:m.S, R:m.R, variant:m.variant,
                                                    stil:m.stil, farge:m.farge, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size, res:2000})
    : prod.pattern==='solspiral' ? solspiral(nmArgs)
    : prod.pattern==='lyskart' ? lyskart({...nmArgs, hour, minute:Number(m.minute)||0})
    : prod.pattern==='tidevann' ? tidevann(nmArgs)
    : prod.pattern==='snokrystall' ? snokrystall({...nmArgs, temp:nmTemp})
    : prod.pattern==='vindblomst'
    ? await vindblomstSvg(m, prod.size, lat, lon, year)
    : prod.pattern==='dagen'
    ? dagen({f1:m.f1, f2:m.f2, anledning:m.anledning, tittel:m.tittel||'', navn:m.navn||'', place:m.name, lat, lon, date:m.date, hour, minute:Number(m.minute)||0, tz:m.tz||'Europe/Oslo', farge:m.farge, sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size})
    : prod.pattern==='natten'
    ? natten({f1:m.f1, f2:m.f2, navn:m.navn||'', place:m.name, lat, lon, date:m.date, hour, weather:await nightWeather(lat,lon,m.date,hour??23,m.tz||await timeZoneAt(lat,lon)), sprak:m.sprak||'en', coords:m.coords!=='0', size:prod.size})
    : prod.pattern==='regnogsol'
    ? regnOgSol({name:m.name, year, lat, lon, size:prod.size, ...(await yearOfWeather(lat,lon,year))})
    : prod.pattern==='fullmaaner'
    ? fullmaaner({f1:m.f1, f2:m.f2, name:m.name, year, lat, lon, tz:m.tz||'Europe/Oslo', farge:m.farge, coords:m.coords!=='0', size:prod.size})
    : solensBuer({f1:m.f1, f2:m.f2, name:m.name, year, lat, lon, coords:m.coords!=='0', size:prod.size});
  // Kreditering (CC BY 4.0 / ODbL) på plakater med værdata eller stedsoppslag
  const cap = m.forklaring==='0' ? '' : caption(prod.pattern, {place:m.name, year, date:m.date, version:m.version, temp:nmTemp, kilde:m.kilde, motiv:m.motiv});
  const svgOut = withCredit(layout(svg,{oppsett:m.lay||'classic',marg:margVal(m.marg)}), {weather:['vindblomst','natten','regnogsol','snokrystall'].includes(prod.pattern)||(prod.pattern==='naturfarger'&&m.motiv==='bjork'), tide:prod.pattern==='tidevann', place:m.osm==='1',
                                  caption:cap, align:prod.pattern==='vindblomst'&&m.style==='5'?'end':'middle', size:prod.size, line:m.linje||''});
  ready ??= initWasm(wasm);  await ready;
  const width = prod.size==='30x40' ? 3543 : 5906;  // 30×40 og 50×70: 300 DPI. 70×100: 5906 px ≈ 214 DPI, så minnebruken ikke blir større enn for 50×70
  const png = new Resvg(svgOut,{fitTo:{mode:'width',value:width},font:{fontBuffers:[jostL,jostR,interR,interM,corR,corI].map(f=>new Uint8Array(f)),loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
  const key=`${s.id}.png`; await env.FILES.put(key,png);
  const a=s.shipping_details?.address||s.customer_details.address, name=s.shipping_details?.name||s.customer_details.name;
  const [first,...rest]=String(name).split(' ');
  const order={
    orderType:'order', orderReferenceId:s.id, customerReferenceId:s.customer_details.email, currency:'NOK',
    items:[{itemReferenceId:s.id, productUid:m.tilkjop?(env[gelatoAddonEnv(m.tilkjop,prod.size)]||addonUid(m.tilkjop,prod.size)):env[`GELATO_UID_${prod.size.replace('x','_')}`], quantity:1,
            files:[{type:'default', url:`${env.PUBLIC_BASE}/files/${key}`}]}],
    shippingAddress:{firstName:first,lastName:rest.join(' ')||first,addressLine1:a.line1,addressLine2:a.line2||'',city:a.city,postCode:a.postal_code,country:a.country,email:s.customer_details.email,phone:s.customer_details.phone||''},
  };
  // «Look up»-kortet i samme pakke (personlige plakater, når A6-kortets Gelato-produkt er satt)
  if(env.GELATO_UID_SEOPP&&['natten','dagen','fullmaaner','lysbaner',...NM].includes(prod.pattern)){
    const card=new Resvg(seOppCard({name:m.name, lat, lon, tz:m.tz||'Europe/Oslo'}),{fitTo:{mode:'width',value:1748},font:{fontBuffers:[jostL,jostR,interR,interM,corR,corI].map(f=>new Uint8Array(f)),loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
    await env.FILES.put(`${s.id}-seopp.png`,card);
    order.items.push({itemReferenceId:`${s.id}-seopp`, productUid:env.GELATO_UID_SEOPP, quantity:1, files:[{type:'default', url:`${env.PUBLIC_BASE}/files/${s.id}-seopp.png`}]});
  }
  const r=await fetch('https://order.gelatoapis.com/v4/orders',{method:'POST',headers:{'X-API-KEY':env.GELATO_API_KEY,'content-type':'application/json'},body:JSON.stringify(order)});
  if(!r.ok) console.error('Gelato-feil', r.status, await r.text());
}

async function vindblomstSvg(m, size, lat, lon, year){
  const tz=m.tz||await timeZoneAt(lat,lon);
  if(m.version==='day'){
    const w=await windHours(lat,lon,m.date,m.date,tz);
    const hrs=w.speed.slice(0,24).map((sp,i)=>[w.dir[i]??0, sp??0, w.gust[i]??0]);
    return vindblomst({f1:m.f1, f2:m.f2, version:'day', style:m.style, size, name:m.name, lat, lon, date:m.date, hrs, title:m.tittel||'', storm:m.storm==='1', coords:m.coords!=='0'});
  }
  const w=await windHours(lat,lon,`${year}-01-01`,`${year}-12-31`,tz);
  return vindblomst({f1:m.f1, f2:m.f2, version:'year', style:m.style, size, name:m.name, lat, lon, year, H:hoursToH(w.speed,w.dir), coords:m.coords!=='0'});
}

// Bjørkeringer (naturfarger, 6.12.2026): de ferdige værfilene på nettsiden (samme åpne ERA5-data, data/vaer/<sted>/<år>.bin)
const VAER='https://almanakknordik.com/data/vaer/';
let vaerSteder=null;
async function vaerSlug(lat,lon){ vaerSteder??=fetch(VAER+'steder.json').then(r=>r.json()).catch(()=>{vaerSteder=null; return [];});
  let best=null, bd=12; for(const p of await vaerSteder){ const r=Math.PI/180, d=6371*Math.acos(Math.min(1,Math.sin(lat*r)*Math.sin(p[2]*r)+Math.cos(lat*r)*Math.cos(p[2]*r)*Math.cos((lon-p[3])*r))); if(d<=bd){bd=d; best=p[1];} }
  return best; }
async function vaerBin(slug,y){ const r=await fetch(`${VAER}${slug}/${y}.bin`); if(!r.ok) throw new Error('nodata'); return new Int16Array(await r.arrayBuffer()); }
