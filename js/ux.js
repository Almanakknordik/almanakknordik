// Configurator page helpers (1.12.2026). Loaded after the page's own configurator script, works on the shared page layout
// (.wall > #frame > #poster, form#f with numbered fieldsets, .sum, button#buy, #o-st). Nothing here changes the poster.
//  1) «Design yours» button at the top of the page, «Make yours» after «How to read it»
//  2) «More options»: rarely changed settings folded away, steps renumbered
//  3) Phone: a bar at the bottom with a small preview, price and Order, shown while the big preview is out of sight
//  4) «Share this design»: the page link holds the whole design
//  5) Before the shop opens: newsletter sign-up instead of an e-mail link
//  6) A row of all nine posters at the top of the configurator: switch poster and keep place, date, name, size and frame
//  8) A list of matching places under «Place or address» while you type
//  10) One place field: the listed towns at once, any place or address after 3 letters, or pick it on a map (9.12.2026)
//  11) Sliders under each date: drag through the years and the days of the year, the preview follows (9.12.2026)
//  7) Phone: the preview stays at the top of the screen while you change things below it, so every change shows at once
import { signup, signupBand } from './nyhetsbrev.js';
import { stedsforslag } from './stedsforslag.js';
import { stedsvelger } from './stedsvelger.js';
import { datoSlidere } from './datoslider.js';
import { seOppCard } from './seopp.js';
import { PLACES } from './konfig.js';
import { lagreNaa } from './flyt.js';
const $ = id => document.getElementById(id);

const CSS = `
.more-opt{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:12px 0}
.more-opt>summary{cursor:pointer;font-size:14px;font-weight:500;list-style:none;display:flex;justify-content:space-between}
.more-opt>summary::after{content:'+';color:var(--soft)} .more-opt[open]>summary::after{content:'–'}
.more-opt>div{display:grid;gap:18px;margin-top:14px}
.share{background:transparent;border:0;color:var(--accink);font:500 14px 'Inter',system-ui,sans-serif;cursor:pointer;padding:6px 0;text-align:left;text-decoration:underline;text-underline-offset:3px}
.mbar{position:fixed;left:0;right:0;bottom:0;z-index:50;display:none;align-items:center;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line);box-shadow:0 -8px 24px -18px #0006}
.mbar.on{display:flex}
.mbar img{width:44px;height:62px;object-fit:contain;background:#e4dfd4;flex:none;cursor:pointer}
.mbar .mt{flex:1;min-width:0;font-size:13px;line-height:1.35}
.mbar .mt b{display:block;font:300 20px 'Jost',system-ui,sans-serif}
.mbar .mt span{display:block;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mbar button{min-height:46px;padding:0 20px;background:var(--ink);color:var(--bg);border:0;font:500 12px 'Inter',system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;cursor:pointer}
@media(min-width:761px){.mbar{display:none!important}}
.seopp{display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:center;border-top:1px solid var(--line);padding-top:14px}
.seopp-img svg{display:block;width:120px;height:auto;box-shadow:0 8px 18px -12px #0007}
.seopp b{display:block;font-weight:500;font-size:15px}.seopp span{display:block;font-size:13.5px;color:var(--soft);line-height:1.45}
#f.giftmode .seopp{display:none}
.pickwrap{grid-column:1/-1;min-width:0}
.pick{display:flex;gap:10px;overflow-x:auto;padding:5px 5px 12px;margin:0 0 18px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
.pick a{flex:none;width:66px;text-decoration:none;color:var(--ink);font-size:12px;line-height:1.3;text-align:center}
.pick img{display:block;width:66px;height:92px;object-fit:cover;border:1px solid var(--line);margin-bottom:6px;opacity:.85}
.pick a:hover img{opacity:1;border-color:var(--ink)}
.pick a[aria-current] img{opacity:1;outline:2px solid var(--ink);outline-offset:2px}
.pick a[aria-current]{font-weight:600}
.pick-h{font-size:13px;font-weight:500;margin:0 0 8px}
@media(pointer:coarse){
  /* trykkflater på mobil (31.12.2026) */
  .chk{min-height:44px} .share{min-height:44px}
  .more-opt{padding:0}.more-opt>summary{min-height:48px;align-items:center}.more-opt>div{padding-bottom:14px}
}
@media(max-width:760px){
  .wall{position:sticky!important;top:0;z-index:20;height:46vh;padding:10px!important;box-shadow:0 10px 16px -14px #0006;align-items:center}
  .wall .frame{width:min(100%,calc((46vh - 20px) * .68))!important}
  .wall .frame.small{width:min(100%,calc((46vh - 20px) * .62))!important}
  .wall .frame.a-hanger{margin-top:6%}
  /* bryteren står i margen ved siden av plakaten, ikke oppå den (31.12.2026) */
  .wall .vis-tog{flex-direction:column;top:6px;right:6px}
  .wall .vis-tog button{min-height:44px;width:54px;padding:4px;line-height:1.2;font-size:11.5px;white-space:normal}
  .pick a{width:62px}.pick img{width:62px;height:87px}
}
`;

export function ux() {
  const form = $('f'), make = $('make') || form?.closest('section');
  if (!form || !make) return;
  if (!make.id) make.id = 'make';
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

  // 8) suggestions while typing a place or address
  stedsforslag($('other'));
  stedsforslag($('dplace'), { map: true });
  // 10) one place field with a map, 11) date sliders
  stedsvelger();
  datoSlidere(form);

  // 6) poster picker
  const PICK=[['the-night','The Night','plakat_natten_oslo.jpg'],['the-day','Our Day','plakat_dagen_oslo.jpg'],['full-moons','Full Moons','plakat_fullmaaner_oslo.jpg'],
    ['sun-spiral','Sun Spiral','plakat_solspiral.jpg'],['light-map','Light Map','plakat_lyskart.jpg'],['snow-crystal','Snow Crystal','plakat_snokrystall.jpg'],
    ['tide-ring','Tide Ring','plakat_tidevann.jpg'],['wind-flower','Wind Flower','plakat_vindblomst_oslo.jpg'],['solens-buer','Solens buer','plakat_solensbuer.jpg']];
  const here = location.pathname.split('/').filter(Boolean).pop();
  const DAY = ['the-night','the-day','sun-spiral','light-map','snow-crystal','tide-ring'];
  const carry = to => {   // what one poster can hand to the next: the rest each page sets itself
    const Q = new URLSearchParams(location.search), q = new URLSearchParams();
    for (const k of ['place','z','valuta','ramme','nc','fx','linje','name']) if (Q.get(k)) q.set(k, Q.get(k));   // linje: kundens egen linje
    const d = Q.get('date') || $('date')?.value; if (d && DAY.includes(here) && DAY.includes(to)) q.set('date', d);
    const who = Q.get('navn') || Q.get('names'); if (who) q.set(to === 'the-day' ? 'names' : 'navn', who);
    const s = q.toString(); return `../${to}/${s ? '?' + s : ''}#make`;
  };
  const pick = document.createElement('div');
  pick.innerHTML = '<p class="pick-h">Choose a poster</p><div class="pick" role="navigation" aria-label="Posters">' + PICK.map(([slug, name, img]) =>
    `<a href="../${slug}/" data-to="${slug}"${slug === here ? ' aria-current="page"' : ''}><img src="../img/${img}" alt="" loading="lazy">${name}</a>`).join('') + '</div>';
  pick.className = 'pickwrap'; make.prepend(pick);
  pick.addEventListener('click', e => { const a = e.target.closest('a[data-to]'); if (a && a.dataset.to !== here) { e.preventDefault(); lagreNaa(); location.href = carry(a.dataset.to); } });
  { const row = pick.querySelector('.pick'), cur = row.querySelector('[aria-current]'); if (cur) row.scrollLeft = cur.offsetLeft - row.clientWidth / 2 + cur.offsetWidth / 2; }

  // 1) calls to action
  const hero = document.querySelector('main > section.band');
  if (hero && hero !== make && !hero.querySelector('.btn')) hero.insertAdjacentHTML('beforeend', '<p><a class="btn" href="#make">Design yours ↓</a></p>');
  for (const s of document.querySelectorAll('main > section')) {
    const log = s.querySelector('.log');
    if (log && /how to read it/i.test(log.textContent)) { s.insertAdjacentHTML('beforeend', '<p style="margin-top:22px"><a class="btn" href="#make">Make yours</a></p>'); break; }
  }
  const nav = document.querySelector('nav a.shop'); if (nav) nav.href = '#make';
  const buy = $('buy'); if (buy && /order this poster/i.test(buy.textContent)) buy.textContent = 'Order';

  // 2) more options
  const sum = form.querySelector('.sum');
  if (sum) {
    const moved = [];
    for (const fs of form.querySelectorAll(':scope > fieldset')) if (/change or leave out/i.test(fs.querySelector('legend')?.textContent || '')) moved.push(fs);
    const cur = form.querySelector('.cur'); if (cur) moved.push(cur);
    const lang = $('sprak')?.closest('div'); if (lang && !lang.querySelector('#date,#place')) moved.push(lang);
    if (moved.length) {
      const d = document.createElement('details'); d.className = 'more-opt';
      d.innerHTML = '<summary>More options: text, coordinates, language, currency</summary><div></div>';
      for (const m of moved) d.lastElementChild.append(m);
      const fs = d.querySelector('fieldset'); if (fs) fs.querySelector('legend').textContent = 'Change or leave out';
      sum.before(d);
    }
    const renumber = () => { let n = 0; for (const lg of form.querySelectorAll(':scope > fieldset > legend')) if (/^\s*\d+\s*·/.test(lg.textContent)) { const t = lg.textContent.replace(/^\s*\d+\s*·/, `${++n} ·`); if (t !== lg.textContent) lg.textContent = t; } };
    renumber(); new MutationObserver(renumber).observe(form, { childList: true });
  }

  // 4) share
  if (buy) {
    buy.insertAdjacentHTML('afterend', '<button type="button" class="share" id="share">Share this design</button>');
    $('share').addEventListener('click', async () => {
      lagreNaa(); const url = location.href, b = $('share');
      try {
        if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url); b.textContent = 'Link copied. Paste it to anyone.';
      } catch (_) { b.textContent = 'Copy the address in your browser to share.'; }
      setTimeout(() => { b.textContent = 'Share this design'; }, 4000);
    });
  }

  // 3) phone bar
  const wall = document.querySelector('.wall'), poster = $('poster');
  if (wall && poster && buy) {
    const bar = document.createElement('div'); bar.className = 'mbar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<img alt=""><div class="mt"><b></b><span></span></div><button type="button" tabindex="-1">Order</button>';
    document.body.append(bar);
    const img = bar.querySelector('img'), price = bar.querySelector('b'), what = bar.querySelector('span');
    let t, ny = true;   // linjen tegnes bare når den vises: å pakke hele plakaten som bilde er tungt på mobil (31.12.2026)
    const refresh = () => {
      ny = true; if (!bar.classList.contains('on')) return;
      clearTimeout(t); t = setTimeout(() => { ny = false;
        const svg = poster.tagName.toLowerCase() === 'svg' ? poster : poster.querySelector('svg');
        if (svg) { try { const x = new XMLSerializer().serializeToString(svg); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.includes('xmlns=') ? x : x.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')); } catch (_) {} }
        price.textContent = $('sum-p')?.textContent || '';
        what.textContent = [$('sum-t')?.textContent, ($('sum-d')?.textContent || '').split(' · ').slice(1).join(' · ')].filter(Boolean).join(' · ');
      }, 250);
    };
    new MutationObserver(refresh).observe(poster, { childList: true, subtree: true, characterData: true, attributes: true });
    if ($('sum-p')) new MutationObserver(refresh).observe($('sum-p'), { childList: true, characterData: true, subtree: true });
    refresh();
    const seen = { wall: true, buy: false, make: false };
    const show = () => { bar.classList.toggle('on', seen.make && !seen.wall && !seen.buy); if (ny) refresh(); };
    const io = new IntersectionObserver(es => { for (const e of es) seen[e.target === wall ? 'wall' : e.target === buy ? 'buy' : 'make'] = e.isIntersecting; show(); });
    io.observe(wall); io.observe(buy); io.observe(form);
    img.addEventListener('click', () => wall.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    bar.querySelector('button').addEventListener('click', () => { (sum || buy).scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => buy.click(), 350); });
  }

  // 9) «Look up» card: shown under the order button for the chosen place, included in the parcel
  // Av fra 2.1.2027: kortet legges ikke i pakken ennå (GELATO_UID_SEOPP er ikke satt i workeren), så siden kan ikke love det.
  const SEOPP_I_PAKKEN = false;
  if (SEOPP_I_PAKKEN && sum && !/regn-og-sol/.test(location.pathname)) {
    sum.insertAdjacentHTML('beforebegin', `<div class="seopp" id="seopp"><div class="seopp-img" id="seopp-img"></div><div><b>Included: a Look up card</b><span>The next full moons over your place, and three things to notice this month. So the poster also sends you outside.</span></div></div>`);
    const show = d => { if (!d || !Number.isFinite(d.lat)) return; const k = `${d.lat},${d.lon}`; if (show.k === k) return; show.k = k;
      try { $('seopp-img').innerHTML = seOppCard({ name: d.name, lat: d.lat, lon: d.lon, tz: d.tz || 'Europe/Oslo' }); } catch (_) {} };
    document.addEventListener('an:place', e => show(e.detail));
    const qp = new URLSearchParams(location.search).get('place'), p = PLACES.find(x => x[0] === qp) || PLACES[0];
    setTimeout(() => { if (!show.k) show({ name: p[0], lat: p[1], lon: p[2], tz: p[3] }); }, 1500);
  }

  // 5) sign-up where the order message says the shop is not open yet
  const st = $('o-st');
  if (st) new MutationObserver(() => { const el = st.querySelector('.o-nl:empty'); if (el) signup(el, { button: 'Tell me' }); }).observe(st, { childList: true });
  signupBand();
}
