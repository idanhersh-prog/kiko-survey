/* KIKO – Hebrew / English.
 * The pages are written in Hebrew. In English mode this script loads assets/i18n-en.js (a Hebrew→English
 * dictionary plus a few patterns for sentences with names or numbers) and translates every text node and
 * label as it appears on screen, including everything the pages render later.
 * Load it first in <head>:  <script src="assets/kiko-i18n.js"></script>
 */
(function () {
  const KEY = 'kiko_lang';
  const doc = document, root = doc.documentElement;
  let lang = 'he';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'he') localStorage.setItem(KEY, q);
    lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'he';
  } catch (e) {}
  root.lang = lang; root.dir = lang === 'en' ? 'ltr' : 'rtl';

  const HEB = /[֐-׿]/;
  const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description'];
  let DICT = null, PATS = [], missing = new Set();

  const norm = s => s.replace(/\s+/g, ' ').trim();
  function tr(s) {
    if (!DICT || !s || !HEB.test(s)) return s;
    const k = norm(s);
    const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0];
    if (DICT[k] !== undefined) return lead + DICT[k] + tail;
    for (const [re, out] of PATS) {
      const m = k.match(re);
      if (m) {
        const r = typeof out === 'function' ? out(m, tr) : out.replace(/\$(\d)/g, (_, i) => tr(m[+i] || ''));
        if (r !== k) { if (HEB.test(r)) missing.add(k); return lead + r + tail; }
      }
    }
    missing.add(k);
    return s;
  }
  function trNode(n) {
    if (n.nodeType === 3) {
      if (HEB.test(n.nodeValue)) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
      return;
    }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.hasAttribute('data-no-tr')) return;
    for (const a of ATTRS) { const v = n.getAttribute(a); if (v && HEB.test(v)) { const t = tr(v); if (t !== v) n.setAttribute(a, t); } }
    if ((n.tagName === 'INPUT' && /^(button|submit)$/i.test(n.type)) && HEB.test(n.value)) n.value = tr(n.value);
    for (let c = n.firstChild; c; c = c.nextSibling) trNode(c);
  }
  function trAll() { trNode(doc.body); if (HEB.test(doc.title)) doc.title = tr(doc.title); }

  /* ---------- the switch: same place on every page, next to read-aloud ---------- */
  function mountSwitch() {
    const slot = [...doc.querySelectorAll('[data-read-slot]')].find(el => el.offsetParent !== null) || doc.querySelector('[data-read-slot]');
    if (doc.querySelector('.k-lang')) return;
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'k-lang'; b.setAttribute('data-no-tr', '');
    b.lang = lang === 'en' ? 'he' : 'en';
    b.textContent = lang === 'en' ? 'עברית' : 'English';
    b.setAttribute('aria-label', lang === 'en' ? 'לעבור לעברית' : 'Switch to English');
    b.onclick = () => { try { localStorage.setItem(KEY, lang === 'en' ? 'he' : 'en'); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); };
    if (slot) slot.insertBefore(b, slot.firstChild); else { b.classList.add('k-lang-float'); doc.body.appendChild(b); }
  }
  const st = doc.createElement('style');
  st.textContent = `.k-lang{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border-radius:999px;border:2px solid #d9c3b0;background:#fffdf9;color:#2f2926;font:inherit;font-weight:800;font-size:15px;padding:6px 14px;cursor:pointer;margin-inline-end:8px}
  .k-lang:hover{border-color:#b6401b}
  .k-lang-float{position:fixed;inset-inline-start:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:300}
  [data-read-slot]{display:inline-flex;align-items:center}
  html.k-wait body{visibility:hidden}`;
  doc.head.appendChild(st);

  function start() {
    mountSwitch();
    if (lang !== 'en') return;
    trAll();
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') trNode(m.target);
        else if (m.type === 'attributes') trNode(m.target);
        else m.addedNodes.forEach(trNode);
      }
      if (HEB.test(doc.title)) doc.title = tr(doc.title);
    }).observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    root.classList.remove('k-wait');
  }

  if (lang === 'en') {
    root.classList.add('k-wait');
    setTimeout(() => root.classList.remove('k-wait'), 2500);           // never leave the page hidden
    const s = doc.createElement('script');
    s.src = (doc.currentScript && doc.currentScript.src || 'assets/kiko-i18n.js').replace(/kiko-i18n\.js.*$/, 'i18n-en.js?v=20261209');
    s.onload = () => { const d = window.KIKO_EN || {}; DICT = {}; Object.keys(d.dict || {}).forEach(k => { DICT[norm(k)] = d.dict[k]; }); PATS = d.patterns || []; ready(); };
    s.onerror = () => { root.classList.remove('k-wait'); };
    doc.head.appendChild(s);
  }
  let domReady = doc.readyState !== 'loading', dictReady = lang !== 'en';
  function ready() { dictReady = true; if (domReady) start(); }
  if (!domReady) doc.addEventListener('DOMContentLoaded', () => { domReady = true; if (dictReady) start(); });
  else if (dictReady) start();

  window.KikoI18n = { lang, t: s => lang === 'en' ? tr(s) : s, missing: () => [...missing] };
})();
