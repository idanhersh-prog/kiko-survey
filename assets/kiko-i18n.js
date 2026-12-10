/* KIKO – Hebrew / English.
 * The pages are written in Hebrew. In English mode this script loads assets/i18n-en.js (a Hebrew→English
 * dictionary plus patterns for sentences with names or numbers) and translates every text node and label
 * as it appears on screen, including everything the pages render later.
 * Switching language happens in place: nothing reloads, so whatever was chosen on the page stays.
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
  const setDir = () => { root.lang = lang; root.dir = lang === 'en' ? 'ltr' : 'rtl'; };
  setDir();

  const HEB = /[֐-׿]/;
  const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description'];
  let DICT = null, PATS = [], missing = new Set(), obs = null, origTitle = null;
  const ORIG_T = new WeakMap(), ORIG_A = new WeakMap(), touched = new Set();   // what we changed, to switch back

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
      const v0 = n.nodeValue;
      if (HEB.test(v0)) { const v = tr(v0); if (v !== v0) { ORIG_T.set(n, v0); touched.add(n); n.nodeValue = v; } }
      return;
    }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.hasAttribute('data-no-tr')) return;
    for (const a of ATTRS) {
      const v = n.getAttribute(a);
      if (v && HEB.test(v)) { const t = tr(v); if (t !== v) { const o = ORIG_A.get(n) || {}; o[a] = v; ORIG_A.set(n, o); touched.add(n); n.setAttribute(a, t); } }
    }
    if ((n.tagName === 'INPUT' && /^(button|submit)$/i.test(n.type)) && HEB.test(n.value)) { const o = ORIG_A.get(n) || {}; o.value = n.value; ORIG_A.set(n, o); touched.add(n); n.value = tr(n.value); }
    for (let c = n.firstChild; c; c = c.nextSibling) trNode(c);
  }
  function trAll() { trNode(doc.body); if (HEB.test(doc.title)) { origTitle = doc.title; doc.title = tr(doc.title); } }
  function restoreAll() {
    touched.forEach(n => {
      if (n.nodeType === 3) { if (ORIG_T.has(n)) n.nodeValue = ORIG_T.get(n); ORIG_T.delete(n); }
      else { const o = ORIG_A.get(n); if (o) { Object.keys(o).forEach(a => a === 'value' ? (n.value = o[a]) : n.setAttribute(a, o[a])); ORIG_A.delete(n); } }
    });
    touched.clear();
    if (origTitle) { doc.title = origTitle; origTitle = null; }
  }
  // forget nodes the page threw away, so the list stays small
  setInterval(() => { touched.forEach(n => { if (!n.isConnected) touched.delete(n); }); }, 15000);
  function watch(on) {
    if (obs) { obs.disconnect(); obs = null; }
    if (!on) return;
    obs = new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData' || m.type === 'attributes') trNode(m.target);
        else m.addedNodes.forEach(trNode);
      }
      if (HEB.test(doc.title)) { origTitle = doc.title; doc.title = tr(doc.title); }
    });
    obs.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  const SRC = (doc.currentScript && doc.currentScript.src) || 'assets/kiko-i18n.js';
  let dictP = null;
  function loadDict() {
    if (dictP) return dictP;
    dictP = new Promise(res => {
      const s = doc.createElement('script');
      s.src = SRC.replace(/kiko-i18n\.js.*$/, 'i18n-en.js?v=20261210');
      s.onload = () => { const d = window.KIKO_EN || {}; DICT = {}; Object.keys(d.dict || {}).forEach(k => { DICT[norm(k)] = d.dict[k]; }); PATS = d.patterns || []; res(true); };
      s.onerror = () => { dictP = null; res(false); };
      doc.head.appendChild(s);
    });
    return dictP;
  }

  /* ---------- the switch: same place on every page, next to read-aloud ---------- */
  let btn = null;
  function label() {
    if (!btn) return;
    btn.lang = lang === 'en' ? 'he' : 'en';
    btn.textContent = lang === 'en' ? 'עברית' : 'English';
    btn.setAttribute('aria-label', lang === 'en' ? 'לעבור לעברית' : 'Switch to English');
  }
  function mountSwitch() {
    if (doc.querySelector('.k-lang')) return;
    const slot = [...doc.querySelectorAll('[data-read-slot]')].find(el => el.offsetParent !== null) || doc.querySelector('[data-read-slot]');
    btn = doc.createElement('button');
    btn.type = 'button'; btn.className = 'k-lang'; btn.setAttribute('data-no-tr', '');
    label();
    btn.onclick = () => setLang(lang === 'en' ? 'he' : 'en');
    if (slot) slot.insertBefore(btn, slot.firstChild); else { btn.classList.add('k-lang-float'); doc.body.appendChild(btn); }
  }
  async function setLang(l) {
    if (l === lang) return;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    if (l === 'en') { const ok = await loadDict(); if (!ok) return; }
    lang = l; setDir(); label();
    if (lang === 'en') { trAll(); watch(true); } else { watch(false); restoreAll(); }
    if (window.speechSynthesis) speechSynthesis.cancel();
    doc.dispatchEvent(new CustomEvent('kiko:lang', { detail: lang }));
    if (window.KikoA11y) KikoA11y.announce(lang === 'en' ? 'English' : 'עברית');
  }

  const st = doc.createElement('style');
  st.textContent = `.k-lang{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border-radius:999px;border:2px solid #d9c3b0;background:#fffdf9;color:#2f2926;font:inherit;font-weight:800;font-size:15px;padding:6px 14px;cursor:pointer;margin-inline-end:8px}
  .k-lang:hover{border-color:#b6401b}
  @media (max-width:560px){.k-lang{padding:6px 10px;font-size:14px;margin-inline-end:6px}}
  .k-lang-float{position:fixed;inset-inline-start:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:300}
  [data-read-slot]{display:inline-flex;align-items:center}
  html.k-wait body{visibility:hidden}`;
  doc.head.appendChild(st);

  // English from the start: hide the page until the first pass (never longer than 2.5s)
  if (lang === 'en') { root.classList.add('k-wait'); setTimeout(() => root.classList.remove('k-wait'), 2500); loadDict(); }
  function start() {
    mountSwitch();
    if (lang !== 'en') return;
    loadDict().then(ok => { if (ok && lang === 'en') { trAll(); watch(true); } root.classList.remove('k-wait'); });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();

  window.KikoI18n = { get lang() { return lang; }, t: s => lang === 'en' ? tr(s) : s, setLang, missing: () => [...missing] };
})();
