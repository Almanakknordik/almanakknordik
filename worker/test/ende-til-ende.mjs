// Hele kjøpet lokalt, uten ekte kontoer: npm run test:e2e
// Starter workeren med «wrangler dev» og en falsk Stripe og Gelato på 127.0.0.1:8788, og sjekker:
// webhook lages selv → utsjekk → betalt (signert webhook) → kø → trykkfil i 300 DPI → Gelato-kladd → status på betalingen. Samme webhook to ganger gir én ordre.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
const MOCK=8788, PORT=8787, WH='whsec_test', logg=[];
const server=createServer((req,res)=>{ let b=''; req.on('data',d=>b+=d); req.on('end',()=>{
  logg.push({url:req.url, body:b, key:req.headers['x-api-key']||req.headers.authorization});
  const svar=req.url==='/v1/checkout/sessions'?{id:'cs_test_e2e',url:'https://checkout.stripe.com/test'}:req.url==='/v4/orders'?{id:'gelato-e2e'}:req.url==='/v1/webhook_endpoints'?{id:'we_e2e',secret:WH}:{};
  res.writeHead(200,{'content-type':'application/json'}); res.end(JSON.stringify(svar)); }); }).listen(MOCK);
const dev=spawn('npx',['wrangler','dev','--port',String(PORT),'--var',`STRIPE_API:http://127.0.0.1:${MOCK}`,'--var',`GELATO_API:http://127.0.0.1:${MOCK}`,
  '--var','STRIPE_SECRET_KEY:sk_test_e2e','--var','GELATO_API_KEY:gelato_e2e'],{stdio:['ignore','pipe','pipe'],env:{...process.env,WRANGLER_SEND_METRICS:'false'}});
let ut=''; dev.stdout.on('data',d=>ut+=d); dev.stderr.on('data',d=>ut+=d);
const vent=async(f,ms,hva)=>{ const t=Date.now(); while(Date.now()-t<ms){ const v=await f(); if(v) return v; await new Promise(r=>setTimeout(r,500)); } throw new Error('Tidsavbrudd: '+hva+'\n'+ut.slice(-3000)); };
const slutt=(kode)=>{ dev.kill(); server.close(); process.exit(kode); };
try{
  await vent(async()=>{ try{ return (await fetch(`http://127.0.0.1:${PORT}/pris`)).ok; }catch(_){ return false; } }, 90000, 'wrangler dev');
  // 1. utsjekk som konfiguratoren sender den
  const c=await (await fetch(`http://127.0.0.1:${PORT}/checkout`,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({product:'fullmaaner-50x70',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',year:2027,currency:'nok',farge:'grafitt',retur:'/full-moons/?place=Oslo&year=2027'})})).json();
  if(c.url!=='https://checkout.stripe.com/test') throw new Error('Utsjekk: '+JSON.stringify(c));
  const sesjon=new URLSearchParams(logg.find(l=>l.url==='/v1/checkout/sessions').body);
  if(sesjon.get('line_items[0][price_data][unit_amount]')!=='64900') throw new Error('Feil pris '+sesjon.get('line_items[0][price_data][unit_amount]'));
  if(sesjon.get('cancel_url')!=='https://almanakknordik.com/full-moons/?place=Oslo&year=2027#make') throw new Error('Tilbake til designet: '+sesjon.get('cancel_url'));
  for(const retur of ['//ond.example/x','https://ond.example/','/\\ond.example/','/../files/x.json',{}]){
    await fetch(`http://127.0.0.1:${PORT}/checkout`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({product:'fullmaaner-50x70',place:'Oslo',lat:59.91,lon:10.75,tz:'Europe/Oslo',year:2027,retur})});
    const til=new URLSearchParams(logg.findLast(l=>l.url==='/v1/checkout/sessions').body).get('cancel_url'); if(til!=='https://almanakknordik.com/full-moons/') throw new Error('Ugyldig retur godtatt: '+til); }
  const metadata={}; for(const [k,v] of sesjon) if(k.startsWith('metadata[')) metadata[k.slice(9,-1)]=v;
  if(logg.filter(l=>l.url==='/v1/webhook_endpoints').length!==1) throw new Error('Webhooken ble ikke laget automatisk');
  const st=await (await fetch(`http://127.0.0.1:${PORT}/oppsett`)).json();
  if(!st.klar||st.stripe!=='test'||logg.filter(l=>l.url==='/v1/webhook_endpoints').length!==1) throw new Error('Oppsett: '+JSON.stringify(st));
  console.log('Webhook laget automatisk én gang, /oppsett sier klar');
  // 2. Stripe melder betalt
  const ev=JSON.stringify({type:'checkout.session.completed',data:{object:{id:'cs_test_e2e',payment_intent:'pi_e2e',metadata,
    payment_status:'paid',customer_details:{email:'kunde@example.com',name:'Ola Giver',phone:'',address:{line1:'Fakturaveien 9',line2:null,city:'Bergen',postal_code:'5003',country:'NO'}},
    collected_information:{shipping_details:{name:'Kari Nordmann',address:{line1:'Testveien 1',line2:null,city:'Oslo',postal_code:'0150',country:'NO'}}}}}});
  const send=async(tekst=ev)=>{ const t=Math.floor(Date.now()/1000), sig=createHmac('sha256',WH).update(`${t}.${tekst}`).digest('hex');
    return fetch(`http://127.0.0.1:${PORT}/stripe-webhook`,{method:'POST',headers:{'stripe-signature':`t=${t},v1=${sig}`},body:tekst}); };
  const ubetalt=JSON.parse(ev); Object.assign(ubetalt.data.object,{id:'cs_test_ubetalt',payment_status:'unpaid'});
  if(!(await send(JSON.stringify(ubetalt))).ok) throw new Error('Ubetalt hendelse avvist');   // skal ikke gi noen ordre, telles under 4
  if(!(await send()).ok) throw new Error('Webhook avvist');
  const bad=await fetch(`http://127.0.0.1:${PORT}/stripe-webhook`,{method:'POST',headers:{'stripe-signature':'t=1,v1=00'},body:ev}); if(bad.status!==400) throw new Error('Usignert webhook ble godtatt');
  // 3. køen tegner og bestiller
  const o=await vent(()=>logg.find(l=>l.url==='/v4/orders'), 180000, 'Gelato-ordre');
  const ordre=JSON.parse(o.body);
  if(ordre.orderType!=='draft') throw new Error('Testnøkkel skal gi Gelato-kladd, fikk '+ordre.orderType);
  if(o.key!=='gelato_e2e') throw new Error('Gelato-nøkkel mangler');
  if(ordre.shippingAddress.postCode!=='0150'||ordre.shippingAddress.lastName!=='Nordmann') throw new Error('Adresse '+JSON.stringify(ordre.shippingAddress));
  const fil=new Uint8Array(await (await fetch(ordre.items[0].files[0].url)).arrayBuffer()), dv=new DataView(fil.buffer);
  const w=dv.getUint32(16), h=dv.getUint32(20);
  if(w!==5906||h!==8268) throw new Error(`Trykkfil ${w}×${h}`);
  console.log(`Gelato-kladd med trykkfil ${w}×${h} (${(fil.length/1e6).toFixed(2)} MB), adresse og nøkkel OK`);
  await vent(()=>logg.find(l=>l.url==='/v1/payment_intents/pi_e2e'&&l.body.includes('gelato-e2e')), 20000, 'status på betalingen');
  console.log('Status skrevet på betalingen i Stripe');
  // 4. samme hendelse igjen gir ikke ny ordre; trykkfiler er de eneste filene som kan hentes
  await send(); await new Promise(r=>setTimeout(r,8000));
  const n=logg.filter(l=>l.url==='/v4/orders').length; if(n!==1) throw new Error(`${n} Gelato-ordrer for én betaling`);
  if((await fetch(`http://127.0.0.1:${PORT}/files/ordre/cs_test_e2e.json`)).status!==404) throw new Error('/files/ viser andre filer');
  const lb=await fetch(`http://127.0.0.1:${PORT}/checkout`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({product:'lysbaner-50x70',place:'Oslo',lat:59.91,lon:10.75,year:2027,motiv:'disc'})});
  if(lb.status!==400) throw new Error('Lanes of Light skal ikke kunne bestilles ennå');
  console.log('Én ordre for to like hendelser, /files/ stengt for andre filer, Lanes of Light stengt. ALT OK'); slutt(0);
}catch(e){ console.error('FEIL:', e.message); slutt(1); }
