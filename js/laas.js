// Midlertidig passordlås. Fjernes ved å slette denne fila og <script src="/js/laas.js"> fra sidene.
// Ikke ekte sikkerhet: siden ligger på GitHub Pages, så innholdet kan nås av den som leter.
(function () {
  var HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
  var KEY = 'an-laas';
  try { if (localStorage.getItem(KEY) === HASH) return; } catch (e) {}
  var css = document.createElement('style');
  css.id = 'an-laas-css';
  css.textContent = 'html.an-last body{visibility:hidden}' +
    '#an-laas{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;' +
    'background:#f4f1ea;color:#2b2b2b;font-family:Jost,Inter,system-ui,sans-serif;visibility:visible}' +
    '#an-laas form{display:flex;flex-direction:column;gap:12px;width:min(320px,calc(100vw - 32px));text-align:center}' +
    '#an-laas .tittel{font-weight:400;font-size:22px;letter-spacing:.06em;margin:0 0 4px}' +
    '#an-laas p{margin:0;font-size:14px;color:#6b6b6b}' +
    '#an-laas input,#an-laas button{font:inherit;font-size:16px;padding:10px 12px;border:1px solid #b9b3a6;border-radius:2px;background:#fff;color:inherit}' +
    '#an-laas button{background:#2b2b2b;color:#f4f1ea;border-color:#2b2b2b;cursor:pointer}' +
    '#an-laas .feil{color:#8a3b2e;min-height:1.2em}';
  document.head.appendChild(css);
  document.documentElement.classList.add('an-last');
  function sha(t) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
      return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function vis() {
    var d = document.createElement('div');
    d.id = 'an-laas';
    d.innerHTML = '<form><div class="tittel">Almanakk Nordik</div><p>Coming soon. Enter the password to continue.</p>' +
      '<input type="password" autocomplete="current-password" aria-label="Password" autofocus>' +
      '<button type="submit">Enter</button><p class="feil" aria-live="polite"></p></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), i = d.querySelector('input');
    i.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      sha(i.value).then(function (h) {
        if (h === HASH) {
          try { localStorage.setItem(KEY, HASH); } catch (e2) {}
          d.remove();
          document.documentElement.classList.remove('an-last');
        } else {
          d.querySelector('.feil').textContent = 'Wrong password.';
          i.select();
        }
      });
    });
  }
  if (document.body) vis(); else document.addEventListener('DOMContentLoaded', vis);
})();
