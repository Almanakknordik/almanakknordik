# «Ditt år» – helautomatisk bestilling

Kunden velger sted, år og plakat på almanakknordik.com og betaler med Stripe. En Cloudflare Worker henter været, tegner plakaten i 300 DPI og sender ordren til Gelato, som trykker og sender. Ingen manuelle steg per ordre.

## Produkter
- **Regn og sol** for et hvilket som helst sted og et år som er over (værdata, se under).
- **Solens buer** for et hvilket som helst sted og år (beregnet, trenger ikke værdata).
- **Vindblomst** (fra konfiguratoren på almanakknordik.com/wind-flower/): et helt år eller én dag (navngitt storm eller egen dato med tittel), tekststil 1/2/5. Workeren bruker samme sted og koordinater som kunden så i forhåndsvisningen, henter timevind (se «Værdata» under) og tegner med `src/vindblomst.js` (samme tegning som nettsiden). 30×40 tegnes i 3:4.
- 30×40, 50×70 og 70×100 cm. Priser i `PRICES` i `src/index.js` (fra 29.11.2026, med mva):

  | | NOK | SEK | DKK | EUR |
  |---|---|---|---|---|
  | 30×40, alle | 449 | 449 | 299 | 39 |
  | 50×70 Regn og sol, Solens buer | 549 | 549 | 369 | 49 |
  | 50×70 Vindblomst, Dagen, Natten, Fullmåner | 649 | 649 | 429 | 59 |
  | 70×100, alle (foreslått) | 749 | 749 | 499 | 65 |

  A3 veggkalender 2027 (selges ikke via denne workeren): 399 kr.
- Valuta: `GET /pris` gir valuta etter besøkerens land (Cloudflare `cf.country`): SE → SEK, DK → DKK, euroland → EUR, ellers NOK. `?valuta=sek` overstyrer. `/checkout` tar `currency` fra konfiguratoren; Gelato faktureres i NOK uansett.
- 70×100 trenger `GELATO_UID_70_100` i `wrangler.toml`. Trykkfilen er 5906 px bred (ca. 214 DPI), så minnebruken ikke går over 50×70.
- Arkformene ligger i `paperBox()` i `src/brand.js`. `npm run test:storrelser` sjekker alle typer i alle størrelser.

## Filer
- `src/render.js` – tegner plakatene (samme utseende som byserien).
- `src/index.js` – Stripe Checkout, webhook og Gelato-ordre.
- `src/weather.js` – værdata fra Open-Meteos åpne datasett på AWS (se under).
- `src/geo.js` – stedsøk og tidssone via Photon/OpenStreetMap.
- `src/om-wasm-worker.js` – laster WASM-leseren i Workeren (`[alias]` i `wrangler.toml`).
- `fonts/` – Jost og Inter (SIL OFL).
- `nettside-endring.html` – kjøpsknappen som skal inn på nettsiden.
- `test/vindblomst-test.mjs` – tegner vindblomst-plakater med lagrede data (`npm run test:vindblomst`).
- `test/render-test.mjs` – tegner to testplakater lokalt (`npm install && npm test`).

## Slik settes det i drift (krever kontoene dine)
1. Cloudflare-konto: `npx wrangler login`, lag R2-bøtta `almanakk-trykkfiler`, og pek `bestill.almanakknordik.com` til workeren.
2. Gelato: lag API-nøkkel, og finn `productUid` for matt plakat 30×40 og 50×70 i produktkatalogen. Fyll inn i `wrangler.toml`.
3. Stripe: `wrangler secret put STRIPE_SECRET_KEY`, lag en webhook til `https://bestill.almanakknordik.com/stripe-webhook` for `checkout.session.completed`, og `wrangler secret put STRIPE_WEBHOOK_SECRET`.
4. `wrangler secret put GELATO_API_KEY`, så `npm run deploy`.
5. Test med Stripe testnøkler og Gelato draft-ordre før ekte salg.

## Ikke testet ennå
Tegningen er testet. Stripe-, Gelato- og Cloudflare-delene er skrevet etter API-dokumentasjonen, men ikke kjørt mot ekte kontoer. 30×40 har et annet sideforhold (3:4) enn plakaten (5:7), så velg «fit» med marg hos Gelato eller tilpass oppsettet.

## Nettsiden bruker samme tegnekode
`src/brand.js`, `src/moon.js`, `src/render.js`, `src/dagen.js`, `src/natten.js`, `src/weather.js` og `src/fullmaaner.js` er kopiert til nettsiden (`js/`), så forhåndsvisningen er nøyaktig det som trykkes. Endrer du en av dem her, kopier den til nettsiden også. `src/vindblomst.js` har samme tegning som `wind-flower/index.html`.
Nettsidene The Night, Full Moons og Solens buer lages fra én mal: `../nettside-konfig/lag_sider.py` (bruker `js/konfig.js`).

## Værdata (endret 29.11.2026)
Open-Meteos gratis API er bare for ikke-kommersiell bruk (https://open-meteo.com/en/terms). Workeren leser derfor de samme modelldataene direkte fra Open-Meteos åpne datasett på AWS, `s3://openmeteo`, som er lisensiert **CC BY 4.0** (kommersiell bruk tillatt med kreditering): https://registry.opendata.aws/open-meteo/
- Fra 1.1.2023: ECMWF IFS 9 km (det API-et bruker som «best match»). 1940–2022: Copernicus ERA5 0,25°.
- Lest med `@openmeteo/file-reader` (bare noen kB per sted). Ingen nøkkel eller konto.
- Kontrollert mot API-et: Oslo 2025 884 mm / 2796 soltimer / 2,58 m/s, München 841 mm / 3010 t / 2,34 m/s (`npm run test:vaer`, krever nett). Også kjørt i ekte Worker-kjøretid (`npx wrangler dev -c test/worker-vaer.toml`).
- Tidssone kom før fra API-et. Nå kommer den fra geokoderen (land → sone), nettleseren eller et oppslag på punktet, og lagres i `metadata[tz]`.
- Mellomlagring: Cloudflare Cache API, ett år for gamle data, ett døgn for de siste 100 dagene (ERA5 kan rettes).
- Stedsøk: Photon (komoot, OpenStreetMap, ODbL) i stedet for Open-Meteos geokoder.
- Kreditering: plakater med værdata får en liten linje nederst («Weather data: ECMWF IFS and Copernicus ERA5 via Open-Meteo (CC BY 4.0)»), og «Place © OpenStreetMap contributors» når stedet er slått opp. Når nettbutikken åpner igjen: samme linje under konfiguratoren og en «Kilder»-side.
- Lisens på WASM-dekoderen (`@openmeteo/file-format-wasm`) er GPL-2.0. Den kjører bare i Workeren og sendes ikke til kunder. Skal nettsidens forhåndsvisning lese data direkte i nettleseren, må vi oppgi kildekode og lisens der, eller la nettsiden hente data fra Workeren.
