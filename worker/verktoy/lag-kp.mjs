// Lager data/kp/<år>.txt for «Northern lights» (Colours of Your Sky): ett tegn per natt, base 36 av Kp×3,
// største Kp i treretimersbolkene som starter 15, 18, 21, 00 og 03 UTC. Kilde: GFZ Potsdam Kp (CC BY 4.0), https://kp.gfz.de
// Kjør fra repoet på en maskin med vanlig internett: node worker/verktoy/lag-kp.mjs 1932 2026
import { writeFileSync, mkdirSync } from 'node:fs';
const [a=1932,b=new Date().getUTCFullYear()]=process.argv.slice(2).map(Number);
mkdirSync(new URL('../../data/kp/',import.meta.url),{recursive:true});
for(let y=a;y<=b;y++){
  const r=await (await fetch(`https://kp.gfz.de/app/json/?start=${y}-01-01T00:00:00Z&end=${y+1}-01-02T06:00:00Z&index=Kp`)).json();
  const m=new Map(r.datetime.map((t,i)=>[t.slice(0,13),r.Kp[i]])); let s='';
  for(let d=Date.UTC(y,0,1); d<Date.UTC(y+1,0,1); d+=864e5){ let mx=-1; for(const h of [15,18,21,24,27]){ const v=m.get(new Date(d+h*36e5).toISOString().slice(0,13)); if(v!=null&&v>mx) mx=v; } if(mx<0) break; s+=Math.round(mx*3).toString(36); }
  if(s.length>=365) { writeFileSync(new URL(`../../data/kp/${y}.txt`,import.meta.url),s+'\n'); console.log(y,s.length); } else console.log(y,'ikke komplett',s.length);
}
