// Fargesjekk (designsystemet, 21.12.2026): finner farger i koden som ikke står i det felles fargesettet (tokens.js).
// Kjør fra repoets rot:  node worker/verktoy/fargesjekk.mjs
// Skriver ut hver ukjent farge, hvor mange ganger den brukes og i hvilke filer. Endrer ingenting.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALLE, AVVIK } from '../../js/tokens.js';

const rot = new URL('../../', import.meta.url).pathname;
const kjent = new Set([...ALLE, ...Object.values(AVVIK).flat().map(c => c.toLowerCase())]);
const mapper = ['js', 'worker/src'];

// Sjekk at de to kopiene av tokens.js er like.
const a = readFileSync(join(rot, 'js/tokens.js'), 'utf8'), b = readFileSync(join(rot, 'worker/src/tokens.js'), 'utf8');
if (a !== b) console.log('OBS: js/tokens.js og worker/src/tokens.js er ikke like.\n');

const funn = new Map();   // farge -> Map(fil -> antall)
for (const m of mapper) for (const f of readdirSync(join(rot, m))) {
  if (!f.endsWith('.js') || f === 'tokens.js') continue;
  const tekst = readFileSync(join(rot, m, f), 'utf8');
  for (const [hex] of tekst.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    const c = hex.toLowerCase(); if (kjent.has(c)) continue;
    if (!funn.has(c)) funn.set(c, new Map());
    const fil = `${m}/${f}`; funn.get(c).set(fil, (funn.get(c).get(fil) || 0) + 1);
  }
}
const rader = [...funn].map(([c, filer]) => [c, [...filer.values()].reduce((s, n) => s + n, 0), [...filer.keys()].join(', ')])
  .sort((x, y) => y[1] - x[1]);
console.log(`Godkjente farger i tokens.js: ${ALLE.length}. Ukjente farger i koden: ${rader.length}.\n`);
for (const [c, n, filer] of rader) console.log(`${c}  ${String(n).padStart(3)}  ${filer}`);
