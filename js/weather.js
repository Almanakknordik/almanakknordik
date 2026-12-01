export async function geocode(place){
  const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name='+encodeURIComponent(place));
  const g=await r.json(); if(!g.results?.length) return null; const p=g.results[0];
  return {name:p.name, lat:p.latitude, lon:p.longitude, country:p.country, timezone:p.timezone};
}
export async function yearOfWeather(lat,lon,year){
  const q=`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${year}-01-01&end_date=${year}-12-31&daily=precipitation_sum,sunshine_duration&timezone=GMT`;
  const a=(await (await fetch(q)).json()).daily; if(!a) throw new Error('Ingen værdata');
  return {rain:a.precipitation_sum.map(v=>v??0), sun:a.sunshine_duration.map(v=>v??0)};
}

// Været én bestemt time (lokal tid på stedet). date 'YYYY-MM-DD', hour 0-23.
export async function nightWeather(lat,lon,date,hour){
  const q=`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${date}&end_date=${date}`+
    `&hourly=temperature_2m,cloud_cover,precipitation,snowfall,wind_speed_10m&wind_speed_unit=ms&timezone=auto`;
  const j=await (await fetch(q)).json(); const h=j.hourly; if(!h) throw new Error('Ingen værdata');
  return {temp:h.temperature_2m[hour], cloud:h.cloud_cover[hour], rain:h.precipitation[hour], snow:h.snowfall[hour],
          wind:h.wind_speed_10m[hour], utcOffset:j.utc_offset_seconds||0};
}

// Vindblomst: timevind for et helt år (til årsrosen) eller én dag (24 timer, lokal tid). Fart i m/s.
export async function windHours(lat,lon,start,end){
  const q=`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${start}&end_date=${end}`+
    `&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=ms&timezone=auto`;
  const h=(await (await fetch(q)).json()).hourly; if(!h) throw new Error('Ingen vinddata');
  return {speed:h.wind_speed_10m, dir:h.wind_direction_10m, gust:h.wind_gusts_10m};
}
