// Trykkfil i full oppløsning uten å sprenge minnet i Workeren (17.12.2026).
// En 50×70-plakat i 300 DPI er 5906 × 8268 px. Tegnet i ett stykke trenger resvg ca. 200 MB, mens en Worker har 128 MB.
// Her tegnes plakaten i vannrette bånd (samme SVG, bare et annet utsnitt av viewBox), og hvert bånd pakkes rett inn i
// PNG-strømmen (CompressionStream 'deflate' = zlib, som er det PNG bruker). Bare ett bånd ligger i minnet om gangen.
// Båndene tegnes med overlapp (PAD) og klippes, så kantutjevningen i skjøtene blir lik (testet piksel for piksel).

const BAND = 384;                       // rader per bånd
const num = s => s.split(/[\s,]+/).filter(Boolean).map(Number);

// Rotens viewBox og størrelse i SVG-enheter
function rot(svg){
  const m = svg.match(/<svg\b[^>]*>/); if(!m) throw new Error('Fant ikke <svg>');
  const tag = m[0], vb = tag.match(/\sviewBox="([^"]+)"/);
  let box = vb ? num(vb[1]) : null;
  if(!box){ const w = tag.match(/\swidth="([\d.]+)/), h = tag.match(/\sheight="([\d.]+)/);
    if(!w||!h) throw new Error('SVG mangler viewBox og størrelse'); box = [0, 0, Number(w[1]), Number(h[1])]; }
  return { tag, index: m.index, box };
}
// Samme SVG, men roten viser bare radene y0..y1 (piksler) i bredde W
function utsnitt(svg, r, W, s, y0, y1){
  const [vx, vy, vw] = r.box;
  const ny = r.tag.replace(/\s(viewBox|width|height|preserveAspectRatio)="[^"]*"/g, '')
    .replace(/^<svg\b/, `<svg width="${W}" height="${y1-y0}" viewBox="${vx} ${vy + y0/s} ${vw} ${(y1-y0)/s}"`);
  return svg.slice(0, r.index) + ny + svg.slice(r.index + r.tag.length);
}

const CRC = (() => { const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c = c&1 ? 0xedb88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
function crc32(parts){ let c = 0xffffffff; for(const p of parts) for(let i=0;i<p.length;i++) c = CRC[(c^p[i])&255]^(c>>>8); return (c^0xffffffff)>>>0; }
function chunk(type, data){
  const head = new Uint8Array(8), dv = new DataView(head.buffer); dv.setUint32(0, data.length);
  const t = new TextEncoder().encode(type); head.set(t, 4);
  const tail = new Uint8Array(4); new DataView(tail.buffer).setUint32(0, crc32([t, data]));
  return [head, data, tail];
}

// Tegner svg til en RGB-PNG som er W piksler bred. Resvg og opts er de samme som ellers (fonter osv., uten fitTo).
export async function trykkPng(Resvg, svg, W, opts = {}){
  const r = rot(svg), [, , vw, vh] = r.box, s = W / vw, H = Math.round(vh * s);
  const PAD = /<filter\b/.test(svg) ? 640 : 64;   // NB: resvg 2.6 krasjer i bånd med Lanes of Light-filtrene, så den selges ikke ennå (se checkout)
  const cs = new CompressionStream('deflate'), skriv = cs.writable.getWriter();
  const ut = [], les = (async () => { const rd = cs.readable.getReader(); for(;;){ const { done, value } = await rd.read(); if(done) break; ut.push(value); } })();
  const { fitTo, ...o } = opts;
  for(let y0 = 0; y0 < H; y0 += BAND){
    const y1 = Math.min(H, y0 + BAND), a = Math.max(0, y0 - PAD), b = Math.min(H, y1 + PAD);
    const rv = new Resvg(utsnitt(svg, r, W, s, a, b), o), img = rv.render();
    const px = img.pixels, w = img.width; img.free(); rv.free();   // frigjør WASM-minnet før neste bånd
    if(w !== W) throw new Error(`Uventet bredde ${w}`);
    const rader = y1 - y0, rad = 1 + W*3, buf = new Uint8Array(rader * rad);
    for(let y = 0; y < rader; y++){
      let i = (y + y0 - a) * W * 4, j = y * rad + 1;     // filter 0 (ingen) først på hver rad
      for(let x = 0; x < W; x++, i += 4, j += 3){
        const al = px[i+3];                               // legg over hvitt papir der det er gjennomsiktig
        if(al === 255){ buf[j]=px[i]; buf[j+1]=px[i+1]; buf[j+2]=px[i+2]; }
        else { const k = 255 - al; buf[j]=px[i]+k; buf[j+1]=px[i+1]+k; buf[j+2]=px[i+2]+k; }   // resvg gir premultiplisert alfa
      }
    }
    await skriv.write(buf);
  }
  await skriv.close(); await les;
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H); ihdr[8] = 8; ihdr[9] = 2;   // 8 bit, RGB
  let n = 0; for(const c of ut) n += c.length;
  const idat = new Uint8Array(n); n = 0; for(const c of ut){ idat.set(c, n); n += c.length; }
  const deler = [new Uint8Array([137,80,78,71,13,10,26,10]), ...chunk('IHDR', ihdr), ...chunk('pHYs', phys()), ...chunk('IDAT', idat), ...chunk('IEND', new Uint8Array(0))];
  let len = 0; for(const d of deler) len += d.length;
  const png = new Uint8Array(len); len = 0; for(const d of deler){ png.set(d, len); len += d.length; }
  return { png, width: W, height: H };
}
// Oppløsning i filen: 300 DPI (piksler per meter), som alle trykkfilene våre har.
function phys(){ const b = new Uint8Array(9), dv = new DataView(b.buffer); const ppm = Math.round(300/0.0254); dv.setUint32(0, ppm); dv.setUint32(4, ppm); b[8] = 1; return b; }
