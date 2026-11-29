// Cloudflare Workers kan ikke laste WASM med fetch(import.meta.url) slik @openmeteo/file-format-wasm gjør i nettleseren.
// wrangler.toml peker pakken hit ([alias]); vi gir Emscripten den ferdig kompilerte modulen i stedet.
// Pakken er GPL-2.0: den kjører bare på serveren (Workeren), og distribueres ikke til kundene.
import factory from '../node_modules/@openmeteo/file-format-wasm/dist/om_file_format.web.js';
import wasmModule from '../node_modules/@openmeteo/file-format-wasm/dist/om_file_format.web.wasm';
export default function OmFileFormat(arg = {}) {
  return factory({ ...arg, instantiateWasm(imports, done) { WebAssembly.instantiate(wasmModule, imports).then(i => done(i)); return {}; } });
}
