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
- 70×100 trenger `GELATO_UID_70_100` i `wrangler.toml`. Alle størrelser tegnes i 300 DPI (70×100 = 8268 px bred).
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

## Slik settes det i drift (17.12.2026, enklest fra 21.12)
Enklest, kan gjøres på mobilen: [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/Almanakknordik/almanakknordik/tree/aapne-betaling/worker). Cloudflare lager R2-bøtta og køen selv; `STRIPE_SECRET_KEY` og `GELATO_API_KEY` legges inn etterpå under workerens Settings → Variables and Secrets og kopierer koden til et eget repo som deployes ved hver endring. Kontoen må ha Workers Paid først. Stripe-webhooken lager workeren selv ved første utsjekk; `https://<worker>/oppsett` viser om alt er klart.

Alternativ med GitHub Actions:
Deploy skjer med GitHub Actions (`.github/workflows/worker.yml`, «Bestilling») når `worker/` endres på main, eller for hånd under Actions → Bestilling → Run workflow. Den kjører testene, lager R2-bøtta og køen første gang, deployer, legger Stripe- og Gelato-nøklene i Cloudflare og lager Stripe-webhooken selv.
Én gang, under GitHub → Settings → Secrets and variables → Actions:
1. `CLOUDFLARE_API_TOKEN` (Cloudflare → My Profile → API Tokens → malen «Edit Cloudflare Workers») og `CLOUDFLARE_ACCOUNT_ID`. Kontoen trenger Workers Paid (5 USD/mnd): gratisplanen har 10 ms CPU, og en trykkfil tar noen sekunder. Velg et workers.dev-underdomene første gang.
2. `GELATO_API_KEY` (Gelato → Developer → API keys).
3. `STRIPE_SECRET_KEY`: først `sk_test_…`. Med testnøkkel blir Gelato-ordren en kladd (ingenting trykkes). Bytt til `sk_live_…` og kjør workflowen igjen for ekte salg; webhooken for live lages da automatisk.
Adressen blir `https://almanakk-ditt-aar.<underdomene>.workers.dev`. Den står i `CHECKOUT`/`PRIS`/`API` på nettsiden (`js/konfig.js`, `index.html`, `wind-flower/`, `the-day/`, `gift/`).

## Slik går en ordre
Utsjekk (`/checkout`) → Stripe Checkout (kort, Vipps og det som er slått på i Stripe) → webhook legger ordren i køen `almanakk-ordrer` → køen tegner trykkfilen i 300 DPI i bånd (`src/trykkpng.js`, holder minnet under 128 MB), lagrer den i R2 og sender ordren til Gelato. Feiler noe, prøves det igjen etter 1–4 minutter. Status står på betalingen i Stripe under Metadata: «Sendt til Gelato» med Gelato-ordrenummer, eller «FEILET – må sjekkes» (detaljer i R2 `feil/<økt>.json`). Samme betaling gir aldri to ordrer (`ordre/<økt>.json` i R2).
Lanes of Light (`lysbaner`) kan ikke bestilles ennå: resvg 2.6 krasjer på filtrene når plakaten tegnes i bånd.

## Tester
- `npm run test:trykkpng`: trykkfil tegnet i bånd er piksel for piksel lik plakaten tegnet i ett stykke.
- `npm run test:e2e`: hele kjøpet lokalt med `wrangler dev` og falsk Stripe/Gelato (pris, signert webhook, kø, 300 DPI-fil, Gelato-kladd, ingen dobbelordre).
- Ikke testet mot ekte kontoer ennå. Første ekte test: Stripe testnøkkel og et testkjøp med kort 4242 4242 4242 4242.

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
