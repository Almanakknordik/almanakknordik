// Newsletter sign-up (1.12.2026). MailerLite with double opt-in: the visitor gets an e-mail and must confirm.
// When the MailerLite account and form exist, put their numbers here (MailerLite > Forms > Embedded form > HTML code:
// the form's action is https://assets.mailerlite.com/jsonp/<ACCOUNT>/forms/<FORM>/subscribe).
// Until then the button opens an e-mail to hei@ with the address filled in, so nobody is lost.
const ML_ACCOUNT = 'MAILERLITE_ACCOUNT_ID', ML_FORM = 'MAILERLITE_FORM_ID';
const LIVE = !ML_ACCOUNT.startsWith('MAILERLITE');
const ROOT = new URL('../', import.meta.url).pathname;   // site root, from js/

const CSS = `
.nl{display:grid;gap:10px;max-width:520px}
.nl .nl-row{display:flex;gap:8px;flex-wrap:wrap}
.nl input[type=email]{flex:1 1 220px;min-height:48px}
.nl button{min-height:48px;padding:0 22px;background:var(--ink);color:var(--bg);border:0;cursor:pointer;font:500 12px 'Inter',system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase}
.nl .nl-fine{font-size:13px;color:var(--soft);margin:0}
.nl .nl-st{font-size:14px;margin:0;min-height:1.2em}
.nl-band{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center}
@media(max-width:760px){.nl-band{grid-template-columns:1fr}}
`;
let styled = false;

// Mount a sign-up form into el.
export function signup(el, opts = {}) {
  if (!el) return;
  if (!styled) { document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`); styled = true; }
  const id = 'nl' + Math.random().toString(36).slice(2, 7);
  el.innerHTML = `<div class="nl" role="form" aria-label="Newsletter sign-up">
    <label for="${id}">${opts.label || 'Your e-mail'}</label>
    <div class="nl-row"><input id="${id}" type="email" name="email" autocomplete="email" required placeholder="name@example.com"><button type="button">${opts.button || 'Sign up'}</button></div>
    <p class="nl-st" role="status"></p>
    <p class="nl-fine">About one letter a month, the evening before the full moon, and a note when the shop opens. Unsubscribe with one click. <a href="${ROOT}privacy/">Privacy</a></p>
  </div>`;
  // A div, not a form: the sign-up can sit inside a configurator's own form, and forms cannot be nested.
  const f = el.querySelector('.nl'), st = f.querySelector('.nl-st'), inp = f.querySelector('input');
  const go = () => {
    const email = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { st.textContent = 'Please check the e-mail address.'; inp.focus(); return; }
    if (!LIVE) {
      location.href = 'mailto:hei@almanakknordik.com?subject=' + encodeURIComponent('Sign me up for the newsletter')
        + '&body=' + encodeURIComponent(`Please add ${email} to the Almanakk Nordik newsletter.\n`);
      st.textContent = 'Your e-mail app opens with the sign-up. Just press send.';
      return;
    }
    // Post into a hidden frame: works without cookies or scripts from MailerLite on this page.
    let fr = document.getElementById('nl-frame');
    if (!fr) { fr = document.createElement('iframe'); fr.name = fr.id = 'nl-frame'; fr.hidden = true; fr.title = 'sign-up'; document.body.append(fr); }
    const post = document.createElement('form');
    post.method = 'post'; post.target = 'nl-frame'; post.hidden = true;
    post.action = `https://assets.mailerlite.com/jsonp/${ML_ACCOUNT}/forms/${ML_FORM}/subscribe`;
    for (const [k, v] of [['fields[email]', email], ['ml-submit', '1'], ['anticsrf', 'true']]) {
      const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; post.append(i);
    }
    document.body.append(post); post.submit(); post.remove();
    f.querySelector('.nl-row').hidden = true;
    st.textContent = 'Almost done: we sent you an e-mail. Click the link in it to confirm.';
  };
  f.querySelector('button').addEventListener('click', go);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}

// A whole band (heading, text, form) placed just before the footer on every page that loads this file.
export function signupBand(opts = {}) {
  const main = document.querySelector('main'); if (!main || document.getElementById('signup')) return;
  main.insertAdjacentHTML('beforeend', `<section class="band line" id="signup"><div class="nl-band">
    <div><p class="log">Letters from the almanac</p><h2>${opts.title || 'The full moon, the evening before.'}</h2>
    <p class="lead">${opts.text || 'A short letter about the sky over your city, once a month. We also tell you when the shop opens on 15 January.'}</p></div>
    <div id="signup-form"></div></div></section>`);
  signup(document.getElementById('signup-form'), opts);
}
