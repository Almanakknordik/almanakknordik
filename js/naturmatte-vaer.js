// Nettleserversjon av dayMeanTemp (workeren bruker Open-Meteo sine åpne S3-filer). Middeltemperatur for én lokal dag.
export async function dayMeanTemp(lat,lon,date,timeZone='auto'){
  const q=`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${date}&end_date=${date}`+
    `&hourly=temperature_2m&timezone=${encodeURIComponent(timeZone||'auto')}`;
  const t=((await (await fetch(q)).json()).hourly?.temperature_2m||[]).filter(v=>v!=null);
  if(!t.length) throw new Error('Ingen temperatur');
  return t.reduce((a,b)=>a+b,0)/t.length;
}
