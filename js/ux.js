// Configurator page helpers (1.12.2026). Loaded after the page's own configurator script, works on the shared page layout
// (.wall > #frame > #poster, form#f with numbered fieldsets, .sum, button#buy, #o-st). Nothing here changes the poster.
//  1) «Design yours» button at the top of the page, «Make yours» after «How to read it»
//  2) «More options»: rarely changed settings folded away, steps renumbered
//  3) Phone: a bar at the bottom with a small preview, price and Order, shown while the big preview is out of sight
//  4) «Share this design»: the page link holds the whole design
//  5) Before the shop opens: newsletter sign-up instead of an e-mail link
import { signup, signupBand } from './nyhetsbrev.js';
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
`;

export function ux() {
  const form = $('f'), make = $('make') || form?.closest('section');
  if (!form || !make) return;
  if (!make.id) make.id = 'make';
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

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
    let n = 0;
    for (const lg of form.querySelectorAll(':scope > fieldset > legend')) lg.textContent = lg.textContent.replace(/^\s*\d+\s*·/, `${++n} ·`);
  }

  // 4) share
  if (buy) {
    buy.insertAdjacentHTML('afterend', '<button type="button" class="share" id="share">Share this design</button>');
    $('share').addEventListener('click', async () => {
      const url = location.href, b = $('share');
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
    let t;
    const refresh = () => {
      clearTimeout(t); t = setTimeout(() => {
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
    const show = () => bar.classList.toggle('on', seen.make && !seen.wall && !seen.buy);
    const io = new IntersectionObserver(es => { for (const e of es) seen[e.target === wall ? 'wall' : e.target === buy ? 'buy' : 'make'] = e.isIntersecting; show(); });
    io.observe(wall); io.observe(buy); io.observe(form);
    img.addEventListener('click', () => wall.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    bar.querySelector('button').addEventListener('click', () => { (sum || buy).scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => buy.click(), 350); });
  }

  // 5) sign-up where the order message says the shop is not open yet
  const st = $('o-st');
  if (st) new MutationObserver(() => { const el = st.querySelector('.o-nl:empty'); if (el) signup(el, { button: 'Tell me' }); }).observe(st, { childList: true });
  signupBand();
}
