// Felles fargesett (designsystemet, vedtatt 21.12.2026): én kilde for alle farger på nettsiden og i plakatmotoren.
// Verdiene er de samme som i merkevareguiden (https://claude.ai/artifact/E7JVKgr9orxFKVHgzxVWpx, «Farger» og «System»).
// js/tokens.js og worker/src/tokens.js skal være like (samme regel som brand.js). Sjekk med: node worker/verktoy/fargesjekk.mjs
// Regel: ny kode henter farger herfra. En farge som ikke står her, skal inn her først (og i guiden), ellers brukes den ikke.

// Grunnpalett (guiden: «Grunnpalett»).
export const GRUNN = {
  papir:   '#ebe5d6',  // plakatpapir
  blekk:   '#33332f',  // grafitt
  rust:    '#a5532f',  // eneste aksent på lys bunn
  rustLys: '#c86a46',  // rust på mørk bunn (4,4 : 1)
  cyan:    '#24426b',  // cyanotypi
  graa:    '#8b8f86',  // små linjer og kreditering (brukes med 75 % dekning)
  lys:     '#f7f5f0',  // nettsidens bakgrunn
  kull:    '#1f1f1d',
  stein:   '#66625b',
  sand:    '#dcd8cf',
};

// Fargeveier kunden kan velge: [bakgrunn, blekk, aksent]. Guiden: «Fargeveier».
export const FARGEVEIER = {
  grafitt:   [GRUNN.papir, GRUNN.blekk, GRUNN.rust],
  natt:      ['#16233a', '#d9c79c', '#d4a95a'],
  cyanotypi: [GRUNN.cyan, GRUNN.papir, GRUNN.papir],
  kull:      [GRUNN.kull, '#e6e0d2', GRUNN.rustLys],
  skumring:  ['#2b3440', '#e6dfcf', '#e0a060'],
  sjo:       [GRUNN.papir, '#24505e', GRUNN.rust],
  mose:      ['#2e3a2f', '#e3e0cf', GRUNN.rustLys],
  moseLys:   ['#dfe2d2', '#2e3a2f', GRUNN.rust],
};

// Datafarger: når et motiv viser kaldt, mildt og varmt. Guiden: «Datafarger». [mørk, lys]
export const DATA = {
  kald: ['#2f4b55', '#6f95a0'],
  mild: ['#7f9170', '#a9b78f'],
  varm: ['#b9773a', '#e0a95e'],
};

// Kjente avvik i dagens kode (21.12.2026): samme navn, litt andre verdier enn guiden. Ikke endret, fordi det ville
// endre plakater som allerede er i salg. Skal avgjøres og så flyttes over til FARGEVEIER.
export const AVVIK = {
  'naturmatte.natt': ['#1f2a36', '#e3dccb', GRUNN.rustLys],  // guiden: natt = #16233a / #d9c79c / #d4a95a
  'naturmatte.mose': ['#2c3a2e', '#dfdcc6', GRUNN.rustLys],  // guiden: mose = #2e3a2f / #e3e0cf
};

// Alle godkjente farger i én liste (brukes av fargesjekk.mjs).
export const ALLE = [...new Set([
  ...Object.values(GRUNN), ...Object.values(FARGEVEIER).flat(), ...Object.values(DATA).flat(),
].map(c => c.toLowerCase()))];
