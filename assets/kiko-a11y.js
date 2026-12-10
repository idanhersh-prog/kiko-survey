/* KIKO – built-in accessibility helpers (no overlay).
 * 1. A "skip to content" link (WCAG 2.4.1).
 * 2. Read-aloud with the device's own Hebrew voice. Reads selected text, or the part of the page
 *    that is on screen now (the active step / dialog / main). Same place on every page (3.2.6).
 * 3. Announcer for short success messages (4.1.3).
 */
(function () {
  const doc = document;
  const synth = window.speechSynthesis;
  let speaking = false, btn = null;

  /* ---------- styles shared by all pages ---------- */
  const css = `
  .k-skip{position:absolute;inset-inline-start:12px;top:-60px;z-index:1000;background:#342d2a;color:#fff;padding:10px 16px;border-radius:12px;font-weight:800;text-decoration:none}
  .k-skip:focus{top:12px}
  .k-read{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;border-radius:999px;border:2px solid #b6401b;background:#fffdf9;color:#8a2f12;font:inherit;font-weight:800;font-size:15px;padding:6px 14px;cursor:pointer}
  .k-read[aria-pressed="true"]{background:#8a2f12;color:#fff}
  .k-read .k-ic{font-size:18px;line-height:1}
  @media (max-width:560px){.k-read .k-lb{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}.k-read{padding:6px 10px}}
  .k-read-float{position:fixed;inset-inline-end:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:300;box-shadow:0 6px 18px rgba(0,0,0,.18)}
  .k-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  .k-tip{position:fixed;z-index:400;width:min(320px,calc(100vw - 24px));background:#fffdf9;color:#2f2926;border:2px solid #b6401b;border-radius:16px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.18);font-size:14.5px;line-height:1.55;text-align:right}
  .k-tip b{display:block;font-size:15.5px;margin-bottom:4px}.k-tip p{margin:0 0 10px}
  .k-tip-x{min-height:44px;border:0;border-radius:999px;background:#c4441c;color:#fff;font:inherit;font-weight:800;padding:8px 18px;cursor:pointer}
  .k-reading{outline:3px dashed #3b6fa8;outline-offset:4px;border-radius:8px}
  :focus-visible{outline:3px solid #1d4f91!important;outline-offset:3px!important}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
  `;
  const st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);

  /* ---------- live region ---------- */
  const live = doc.createElement('div');
  live.className = 'k-sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  function announce(msg) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); }

  /* ---------- what to read ---------- */
  function visible(el) { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }
  function region() {
    const sel = window.getSelection && String(window.getSelection()).trim();
    if (sel) return { text: sel };
    const order = ['#kidWorld .kw-main', '[role="dialog"]:not([hidden])', '.overlay.open', '.step.active', '.step.on', '[data-read]', 'main', 'body'];
    for (const q of order) { const el = [...doc.querySelectorAll(q)].find(visible); if (el) return { el }; }
    return { el: doc.body };
  }
  function textOf(el) {
    const parts = [];
    const walk = n => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t) parts.push(t); return; }
      if (n.nodeType !== 1) return;
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || n.getAttribute('aria-hidden') === 'true' || n.classList.contains('k-read') || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
      if (n.tagName === 'IMG') { const a = (n.getAttribute('alt') || '').trim(); if (a) parts.push(a); return; }
      if (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') { const l = n.getAttribute('aria-label') || n.placeholder || ''; if (l) parts.push(l); return; }
      const block = /^(P|H[1-6]|LI|DIV|SECTION|BUTTON|A|LABEL|SMALL|B|SPAN|LEGEND|FIGCAPTION|TD|TH)$/.test(n.tagName);
      n.childNodes.forEach(walk);
      if (block && /^(P|H[1-6]|LI|BUTTON|LEGEND|LABEL|TD)$/.test(n.tagName)) parts.push('.');
    };
    walk(el);
    return parts.join(' ').replace(/\s*\.\s*(\.\s*)+/g, '. ').replace(/([.!?])\s*\./g, '$1').trim();
  }
  /* voices load late in Chrome/Edge: keep the list fresh and wait for it before the first read */
  let voices = [];
  const loadVoices = () => { try { voices = synth ? synth.getVoices() : []; } catch (e) { voices = []; } };
  if (synth) { loadVoices(); if ('onvoiceschanged' in synth) synth.addEventListener('voiceschanged', loadVoices); }
  const waitVoices = () => new Promise(res => {
    if (voices.length || !synth) return res();
    let done = false; const end = () => { if (!done) { done = true; loadVoices(); res(); } };
    synth.addEventListener('voiceschanged', end, { once: true }); setTimeout(end, 1200);
  });
  const isHe = v => /^(he|iw)([-_]|$)/i.test(v.lang || '') || /hebrew|עברית|asaf|carmit|hila|avri/i.test(v.name || '');
  const EN = () => document.documentElement.lang === 'en';
  function heVoice() {
    if (EN()) { const en = voices.filter(v => /^en([-_]|$)/i.test(v.lang || '')); return en.find(v => /natural|online|neural/i.test(v.name)) || en.find(v => /en-US/i.test(v.lang)) || en[0] || null; }
    const he = voices.filter(isHe);
    // prefer natural / online voices (e.g. Edge's Hila and Avri), then any Hebrew voice
    return he.find(v => /natural|online|neural/i.test(v.name)) || he[0] || null;
  }
  /* no Hebrew voice on this device: say so, and how to add one (instead of reading Hebrew with an English voice) */
  let tip = null;
  function noVoiceTip() {
    if (tip) { tip.querySelector('button').focus(); return; }
    const ua = navigator.userAgent, win = /Windows/i.test(ua), mac = /Macintosh/i.test(ua) && !/Mobile/i.test(ua), ios = /iPhone|iPad/i.test(ua), and = /Android/i.test(ua), edge = /Edg\//.test(ua);
    const how = win ? (edge ? 'בהגדרות Windows: זמן ושפה ← דיבור ← הוספת קולות ← עברית.' : 'הכי פשוט: לפתוח את האתר בדפדפן Edge – יש בו קול עברי מובנה. או בהגדרות Windows: זמן ושפה ← דיבור ← הוספת קולות ← עברית, ואז לרענן את הדף.')
      : mac || ios ? 'בהגדרות: נגישות ← תוכן מוקרא ← קולות ← עברית (כרמית).'
      : and ? 'בהגדרות: נגישות ← המרת טקסט לדיבור ← מנוע Google ← התקנת נתוני קול ← עברית.'
      : 'יש להוסיף קול עברי בהגדרות ההקראה של המכשיר.';
    tip = doc.createElement('div'); tip.className = 'k-tip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-labelledby', 'kTipT');
    tip.innerHTML = '<b id="kTipT">אין קול בעברית במכשיר הזה</b><p>' + how + '</p><button type="button" class="k-tip-x">הבנתי</button>';
    doc.body.appendChild(tip);
    if (btn) {   // just under the button, kept on screen; the button's own place stays untouched
      const r = btn.getBoundingClientRect(), w = tip.offsetWidth;
      tip.style.top = Math.min(r.bottom + 8, innerHeight - tip.offsetHeight - 12) + 'px';
      tip.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px';
    } else { tip.style.top = '12px'; tip.style.left = '12px'; }
    const close = () => { if (tip) { tip.remove(); tip = null; if (btn) btn.focus(); } };
    tip.querySelector('button').onclick = close;
    tip.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    tip.querySelector('button').focus();
  }

  function stop() { if (synth) synth.cancel(); speaking = false; setBtn(false); doc.querySelectorAll('.k-reading').forEach(e => e.classList.remove('k-reading')); }
  function setBtn(on) { if (!btn) return; btn.setAttribute('aria-pressed', String(on)); btn.querySelector('.k-lb').textContent = on ? 'עצירה' : 'הקראה'; btn.querySelector('.k-ic').textContent = on ? '⏹' : '🔊'; }
  async function read() {
    if (!synth) { announce('ההקראה לא נתמכת בדפדפן הזה'); return; }
    if (speaking) { stop(); return; }
    const r = region(); const text = r.text || textOf(r.el);
    if (!text) return;
    await waitVoices();
    const voice = heVoice();
    if (!voice) { noVoiceTip(); return; }
    const chunks = (text.match(/[^.!?]+[.!?]?/g) || [text]).map(c => c.trim()).filter(Boolean);
    synth.cancel();
    speaking = true; setBtn(true);
    if (r.el) r.el.classList.add('k-reading');
    chunks.forEach((c, i) => {
      const u = new SpeechSynthesisUtterance(c);
      u.voice = voice; u.lang = voice.lang || (EN() ? 'en-US' : 'he-IL'); u.rate = 0.95;
      if (i === chunks.length - 1) u.onend = u.onerror = stop;
      synth.speak(u);
    });
  }

  function mount() {
    doc.body.appendChild(live);
    // skip link
    const main = doc.querySelector('main') || doc.querySelector('[data-read]');
    if (main) {
      if (!main.id) main.id = 'main';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      const a = doc.createElement('a'); a.className = 'k-skip'; a.href = '#' + main.id; a.textContent = 'דילוג לתוכן';
      doc.body.insertBefore(a, doc.body.firstChild);
    }
    // read-aloud button: inside [data-read-slot] if the page has one, otherwise floating
    btn = doc.createElement('button');
    btn.type = 'button'; btn.className = 'k-read'; btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span class="k-ic" aria-hidden="true">🔊</span><span class="k-lb">הקראה</span>';
    btn.title = 'הקראת התוכן שעל המסך (או טקסט מסומן)';
    btn.addEventListener('click', read);
    const slots = [...doc.querySelectorAll('[data-read-slot]')];
    const shown = el => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (getComputedStyle(n).display === 'none') return false; return true; };
    const slot = slots.find(shown) || slots[0];
    if (slot) slot.appendChild(btn); else { btn.classList.add('k-read-float'); doc.body.appendChild(btn); }
    keepLang();
    window.addEventListener('pagehide', stop);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && speaking) stop(); });
  }
  /* ---------- 2.2.2: endless decorative motion stops by itself after 5 seconds ---------- */
  function calm() {
    if (!doc.getAnimations) return;
    doc.getAnimations().forEach(an => {
      const t = an.effect && an.effect.getComputedTiming && an.effect.getComputedTiming();
      const el = an.effect && an.effect.target;
      if (!t || t.iterations !== Infinity || !el || (el.closest && el.closest('.spinner,[data-keep-motion]'))) return;
      if ((an.currentTime || 0) > 5000) an.pause();
    });
  }
  setInterval(calm, 1500);

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount); else mount();

  // the language switch always sits right before the read-aloud button
  function keepLang() { const lg = doc.querySelector('.k-lang'); if (lg && btn && btn.parentNode && lg.nextSibling !== btn) { lg.classList.remove('k-lang-float'); btn.parentNode.insertBefore(lg, btn); } }
  window.KikoA11y = { announce, read, stop, mountReadButton: el => { if (btn && el) { btn.classList.remove('k-read-float'); el.appendChild(btn); keepLang(); } } };
})();
