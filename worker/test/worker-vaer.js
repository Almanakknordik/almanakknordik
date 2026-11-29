// Røyktest i ekte Worker-kjøretid: `npx wrangler dev -c test/worker-vaer.toml`, åpne /?lat=59.86&lon=10.81
import { yearOfWeather, windHours } from '../src/weather.js';
export default { async fetch(req) {
  const u = new URL(req.url), lat = +(u.searchParams.get('lat') ?? 59.8594), lon = +(u.searchParams.get('lon') ?? 10.8083), t = Date.now();
  const y = await yearOfWeather(lat, lon, 2025), w = await windHours(lat, lon, '2025-01-01', '2025-12-31', 'UTC');
  const s = a => a.reduce((x, v) => x + (v ?? 0), 0);
  return Response.json({ rain: Math.round(s(y.rain)), sunHours: Math.round(s(y.sun) / 3600), wind: +(s(w.speed) / w.speed.length).toFixed(2), ms: Date.now() - t });
} };
