/* KIKO Lite – concept configurator and DEMO order (no payment, no file, no personal data).
 *
 * Three separate things, kept apart on purpose:
 *   1. the choice     – a small JSON of product ids only (no names, no questionnaire answers)
 *   2. the preview    – a three.js model drawn from those ids (illustration, not a production file)
 *   3. production     – NOT here. Verified 3MF files would be prepared and delivered securely,
 *                       after engineering and safety checks, by a future payment step.
 *
 * Usage:  const { open } = await import('./assets/kiko-lite.js');
 *         open({ suggest: { color:'green', feel:'bumps', families:['lines'] }, onClose(){...} });
 *         mount(element, options)  // inline, for lite.html
 */
import * as THREE from './vendor/three.module.min.js';

/* ---------- catalogue of choices (stable ids) ---------- */
export const PRODUCT = 'kiko-lite', VERSION = 'prototype-v01';
// only textures that have a matching 3D asset in the prototype model are offered
const TEXTURES = [
  { id: 'waves',   name: 'גלים',             note: 'פסים גליים ורכים' },
  { id: 'bumps',   name: 'בליטות מעוגלות',   note: 'בליטות עגולות ללחיצה' },
  { id: 'grooves', name: 'חריצים אלכסוניים', note: 'חריצים שעוקבים אחריהם באצבע' }
];
const COLORS = [
  { id: 'olive',  name: 'ירוק זית', hex: '#6f8f5e' },
  { id: 'red',    name: 'אדום',     hex: '#d2483f' },
  { id: 'blue',   name: 'כחול',     hex: '#3f74b8' },
  { id: 'orange', name: 'כתום',     hex: '#ee8a3a' },
  { id: 'purple', name: 'סגול',     hex: '#8a63c9' },
  { id: 'yellow', name: 'צהוב',     hex: '#e9bb2f' }
];
const FACES = [
  { id: 'happy',   name: 'שמח' },
  { id: 'excited', name: 'נלהב' },
  { id: 'calm',    name: 'רגוע' }
];
const RINGS = [['top', 'עליונה'], ['middle', 'אמצעית'], ['bottom', 'תחתונה']];
const PRICE_TEXT = '$12';
const WARNING = 'KIKO Lite הוא אב־טיפוס רעיוני שנמצא בפיתוח. טרם נבדקה עמידתו בתקני הבטיחות הרלוונטיים. הוא אינו זמין לרכישה, להורדה או לשימוש בשלב זה. זוהי הזמנת הדגמה בלבד.';

/* Future payment hook. Keep null: no checkout is connected.
 * When sales are allowed (after engineering, safety and IP checks), a provider such as Gumroad
 * gets ONLY the config ids below – never names, questionnaire answers or sensory data. */
const PAYMENT_PROVIDER = null;

/* ---------- a first suggestion from the match (product ids only) ---------- */
function suggestion(s) {
  s = s || {};
  const byFeel = { smooth: 'waves', soft: 'waves', unknown: 'waves', lines: 'grooves', bumps: 'bumps', strong: 'bumps' };
  const byFamily = f => /line|twist|groove|chevron|rib/.test(f) ? 'grooves' : /bump|spike|dimple|bubble/.test(f) ? 'bumps' : 'waves';
  const first = byFeel[s.feel] || 'waves';
  const second = (s.families || []).map(byFamily).find(t => t !== first) || TEXTURES.find(t => t.id !== first).id;
  const third = TEXTURES.map(t => t.id).find(t => t !== first && t !== second);
  const color = { green: 'olive', red: 'red', blue: 'blue' }[s.color] || 'olive';
  const face = { green: 'happy', red: 'excited', blue: 'calm' }[s.color] || 'happy';
  return { product: PRODUCT, version: VERSION, bodyColor: color, face, top: first, middle: second, bottom: third, orderMode: 'demo' };
}

/* ---------- small helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = (list, id) => list.find(x => x.id === id) || list[0];
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function announce(t) { if (window.KikoA11y) KikoA11y.announce(t); }

/* tiny SVG icons for the choices */
function faceSVG(id) {
  const eyes = id === 'excited' ? '<path d="M9 13l4 2.5-4 2.5M27 13l-4 2.5 4 2.5"/>' : id === 'calm' ? '<path d="M8 15h6M22 15h6"/>' : '<path d="M8 16q3-4 6 0M22 16q3-4 6 0"/>';
  const mouth = id === 'excited' ? '<path d="M15 22q3 4 6 0z" fill="#2b2522"/>' : id === 'calm' ? '<path d="M16 23q2 1.5 4 0"/>' : '<path d="M14 22q4 4 8 0"/>';
  return `<svg viewBox="0 0 36 32" width="36" height="32" aria-hidden="true" fill="none" stroke="#2b2522" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${eyes}${mouth}</svg>`;
}
function textureSVG(id) {
  const inner = id === 'waves'
    ? '<path d="M4 9q4-4 8 0t8 0 8 0M4 17q4-4 8 0t8 0 8 0M4 25q4-4 8 0t8 0 8 0"/>'
    : id === 'bumps'
    ? '<circle cx="9" cy="9" r="3"/><circle cx="19" cy="9" r="3"/><circle cx="29" cy="9" r="3"/><circle cx="14" cy="18" r="3"/><circle cx="24" cy="18" r="3"/><circle cx="9" cy="27" r="3"/><circle cx="19" cy="27" r="3"/><circle cx="29" cy="27" r="3"/>'
    : '<path d="M4 14L14 4M4 24L24 4M8 30L32 6M18 30L32 16M28 30l4-4"/>';
  return `<svg viewBox="0 0 36 34" width="36" height="34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${inner}</svg>`;
}

/* ---------- styles (scoped under .klite) ---------- */
const CSS = `
.klite{--ink:#2f2926;--muted:#6b625c;--line:#e2cfbf;--paper:#fffdf9;--orange:#c4441c;--green:#2f6b45;color:var(--ink);font-family:Arial,"Segoe UI",sans-serif}
.klite *{box-sizing:border-box}
.klite-overlay{position:fixed;inset:0;z-index:500;background:#f7ead8;overflow:auto;-webkit-overflow-scrolling:touch}
.klite-bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 16px;background:rgba(247,234,216,.94);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
.klite-bar h2{margin:0;font-family:Fredoka,Arial,sans-serif;font-size:22px;font-weight:600;white-space:nowrap}
.klite-bar .sp{flex:1}
.klite-tag{font-size:12px;font-weight:900;background:#5f5650;color:#fff;border-radius:99px;padding:3px 10px}
.klite-x{min-height:44px;border:2px solid var(--line);background:var(--paper);border-radius:999px;padding:6px 16px;font:inherit;font-weight:800;color:var(--ink);cursor:pointer}
.klite-wrap{max-width:1120px;margin:0 auto;padding:16px}
.klite-warn{display:flex;gap:10px;align-items:flex-start;background:#fff3e6;border:2px solid #e3a06f;border-radius:16px;padding:10px 14px;font-size:14.5px;line-height:1.5;color:#5a2a10;margin:0 0 14px}
.klite-warn b{flex:none}
.klite-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;align-items:start}
.klite-view{position:sticky;top:76px;background:radial-gradient(circle at 50% 58%,#fff7ee 0%,#f6e6d5 70%);border:1px solid var(--line);border-radius:28px;padding:10px 10px 14px}
.klite-canvas{display:block;width:100%;height:min(62vh,560px);touch-action:none;cursor:grab;border-radius:20px;outline-offset:4px}
.klite-canvas:active{cursor:grabbing}
.klite-ctrl{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px}
.klite-ctrl button{min-height:44px;min-width:44px;border:2px solid var(--line);background:var(--paper);border-radius:999px;padding:6px 14px;font:inherit;font-weight:800;color:var(--ink);cursor:pointer}
.klite-hint{text-align:center;color:var(--muted);font-size:13.5px;margin:6px 0 0}
.klite-nogl{display:grid;place-items:center;height:260px;text-align:center;color:var(--muted);padding:20px}
.klite-panel h3{font-family:Fredoka,Arial,sans-serif;font-weight:600;font-size:19px;margin:18px 0 8px}
.klite-panel h3:first-child{margin-top:0}
.klite-sug{background:#eef7f0;color:#2f5a3a;border-radius:14px;padding:8px 12px;font-size:14.5px;line-height:1.5;margin:0 0 6px}
.klite-opts{display:flex;flex-wrap:wrap;gap:8px;border:0;padding:0;margin:0}
.klite-opts legend{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.klite-opt{position:relative}
.klite-opt input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.klite-opt span{display:inline-flex;align-items:center;gap:8px;min-height:48px;border:2px solid var(--line);background:#fff;border-radius:16px;padding:6px 12px;font-weight:700;font-size:15px}
.klite-opt input:checked + span{border-color:var(--orange);box-shadow:0 0 0 3px rgba(196,68,28,.16);background:#fffaf5}
.klite-opt input:focus-visible + span{outline:3px solid #1d4f91;outline-offset:3px}
.klite-sw{width:24px;height:24px;border-radius:50%;border:2px solid rgba(0,0,0,.15);flex:none}
.klite-ring{display:grid;grid-template-columns:88px minmax(0,1fr);gap:8px;align-items:center;margin-bottom:8px}
.klite-ring > b{font-size:15px}
.klite-ring .klite-opt span{color:var(--ink)}
.klite-fixed{font-size:13.5px;color:var(--muted);margin:4px 0 0;line-height:1.5}
.klite-order{margin-top:20px;background:var(--paper);border:1px solid var(--line);border-radius:22px;padding:16px}
.klite-sum{list-style:none;margin:0 0 10px;padding:0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:15px}
.klite-sum dt{color:var(--muted)}
.klite-sum dd{margin:0;font-weight:800}
.klite-price{display:flex;align-items:baseline;gap:10px;margin:8px 0}
.klite-price b{font-family:Fredoka,Arial,sans-serif;font-size:30px}
.klite-price small{color:var(--muted)}
.klite-file{font-size:14px;color:var(--ink);background:#f4efe9;border-radius:12px;padding:8px 12px;margin:0 0 10px;line-height:1.5}
.klite-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;width:100%;border:0;border-radius:999px;background:var(--orange);color:#fff;font:inherit;font-weight:800;font-size:18px;padding:12px 22px;cursor:pointer;box-shadow:0 8px 18px rgba(196,68,28,.25)}
.klite-btn.ghost{background:var(--paper);color:var(--ink);border:2px solid var(--line);box-shadow:none;font-size:16px}
.klite-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.klite-row > *{flex:1 1 180px}
.klite-done{text-align:center;padding:10px 4px}
.klite-done .big{font-size:44px}
.klite-done h3{margin:6px 0;font-size:22px}
@media (max-width:820px){
  .klite-grid{grid-template-columns:minmax(0,1fr);gap:14px}
  .klite-view{position:relative;top:0}
  .klite-canvas{height:min(48vh,420px)}
  .klite-ring{grid-template-columns:minmax(0,1fr)}
  .klite-bar h2{font-size:19px}
  .klite-bar{gap:8px;padding:8px 12px}
  .klite-tag{font-size:11px;padding:2px 8px}
  .klite-x{padding:6px 12px;font-size:14px}
  .klite-ctrl button{padding:6px 11px;font-size:14px}
}
`;

/* ---------- 3D: a model built from the ids ---------- */
function faceCanvas(bodyHex, face) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bodyHex; g.fillRect(0, 0, 2048, 256);
  // the front of the head is the middle of the texture (u = 0.5)
  g.save(); g.translate(1024, 132); g.scale(1.45, 1.45); g.strokeStyle = '#2b2522'; g.fillStyle = '#2b2522'; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round';
  const eye = (x, kind) => {
    g.beginPath();
    if (kind === 'excited') { const s = Math.sign(x); g.moveTo(x + 16 * s, -26); g.lineTo(x - 12 * s, -10); g.lineTo(x + 16 * s, 6); }   // > <
    else if (kind === 'calm') { g.moveTo(x - 18, -10); g.lineTo(x + 18, -10); }
    else { g.moveTo(x - 20, -4); g.quadraticCurveTo(x, -34, x + 20, -4); }
    g.stroke();
  };
  eye(-62, face); eye(62, face);
  g.beginPath();
  if (face === 'excited') { g.moveTo(-20, 22); g.quadraticCurveTo(0, 62, 20, 22); g.closePath(); g.fill(); }
  else if (face === 'calm') { g.moveTo(-14, 30); g.quadraticCurveTo(0, 40, 14, 30); g.stroke(); }
  else { g.moveTo(-24, 22); g.quadraticCurveTo(0, 50, 24, 22); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function logoCanvas(bodyHex) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bodyHex; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#fffdf9'; g.font = '900 78px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('KIKO', 512, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// surface height of each texture at angle a (radians) and height y (0..1 inside the ring)
function relief(id, a, y, R) {
  if (id === 'waves') return 0.07 * Math.sin(2 * Math.PI * (y * 3 + 0.12 * Math.sin(4 * a)));
  if (id === 'grooves') return -0.085 * Math.pow(Math.max(0, Math.cos(12 * a + 7 * y)), 8);
  // rounded bumps on a staggered grid
  const rows = 4, per = 13, rb = 0.17;
  let best = 0;
  for (let r = 0; r < rows; r++) {
    const cy = (r + 0.5) / rows, off = (r % 2) * Math.PI / per;
    const k = Math.round((a - off) / (2 * Math.PI / per));
    for (const kk of [k - 1, k, k + 1]) {
      const ca = off + kk * 2 * Math.PI / per;
      let da = a - ca; da = Math.atan2(Math.sin(da), Math.cos(da));
      const dx = da * R, dy = (y - cy) * 1.0;
      const d = Math.hypot(dx, dy);
      if (d < rb) best = Math.max(best, Math.sqrt(1 - (d / rb) ** 2));
    }
  }
  return 0.1 * best;
}
function ringGeometry(id, R, H, rIn) {
  const radial = 168, vert = 56, pos = [], uv = [], idx = [];
  // outer textured wall; relief fades to zero at the edges so the caps meet it cleanly
  for (let j = 0; j <= vert; j++) {
    const v = j / vert, y = (v - 0.5) * H, fade = Math.min(1, Math.min(v, 1 - v) / 0.12);
    const edge = 1 - 0.05 * (1 - Math.min(1, Math.min(v, 1 - v) / 0.06));   // small chamfer
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2;
      const r = (R + relief(id, a, v, R) * fade) * edge;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(i / radial, v);
    }
  }
  for (let j = 0; j < vert; j++) for (let i = 0; i < radial; i++) {
    const a = j * (radial + 1) + i, b = a + radial + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  wall.setIndex(idx); wall.computeVertexNormals();
  const capTop = new THREE.RingGeometry(rIn, R * 0.95, radial, 1); capTop.rotateX(-Math.PI / 2); capTop.translate(0, H / 2, 0);
  const capBot = new THREE.RingGeometry(rIn, R * 0.95, radial, 1); capBot.rotateX(Math.PI / 2); capBot.translate(0, -H / 2, 0);
  return [wall, capTop, capBot];
}
/* a piece with a printed wall (face or logo) and one rounded end */
function capped(r, h, roundTop, tex, hex) {
  const g = new THREE.Group(), rr = Math.min(0.32, h / 2.2);
  const plain = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62 });
  const wallH = h - rr;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wallH, 128, 1, true, Math.PI, Math.PI * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 }));
  wall.position.y = roundTop ? -rr / 2 : rr / 2; g.add(wall);
  const pts = [], n = 12;
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 * (i / n); pts.push(new THREE.Vector2(r - rr + Math.cos(t) * rr, Math.sin(t) * rr)); }
  pts.push(new THREE.Vector2(0.001, rr));
  const round = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), plain);
  if (roundTop) round.position.y = h / 2 - rr; else { round.rotation.x = Math.PI; round.position.y = -h / 2 + rr; }
  g.add(round);
  const flat = new THREE.Mesh(new THREE.CircleGeometry(r, 128), plain);
  if (roundTop) { flat.rotation.x = Math.PI / 2; flat.position.y = -h / 2; } else { flat.rotation.x = -Math.PI / 2; flat.position.y = h / 2; }
  g.add(flat);
  return g;
}

function makeViewer(canvas, onFail) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); }
  catch (e) { onFail(); return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6ec, 0x8a6a55, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(3.5, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2c8, 0.9); rim.position.set(-5, 2, -4); scene.add(rim);
  const model = new THREE.Group(); scene.add(model);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshBasicMaterial({ color: 0x5a3a24, transparent: true, opacity: 0.12 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.36; scene.add(shadow);

  const R = 1.22, H = 0.98, GAP = 0.12, POST = 0.55;
  const ringY = { bottom: -1.63 + H / 2, middle: -1.63 + H + GAP + H / 2, top: -1.63 + 2 * (H + GAP) + H / 2 };
  let parts = { rings: {} }, current = null;
  const disposeObj = o => { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };

  function build(cfg) {
    const hex = byId(COLORS, cfg.bodyColor).hex;
    const mat = () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62, metalness: 0.02 });
    if (!current || current.bodyColor !== cfg.bodyColor || current.face !== cfg.face) {
      ['head', 'base', 'post'].forEach(k => { if (parts[k]) { model.remove(parts[k]); disposeObj(parts[k]); } });
      // one fixed body: head + post + base (printed as one piece)
      // head: a straight wall that carries the face, with a rounded top; base: a wall with the logo, rounded bottom
      const head = capped(1.3, 1.1, true, faceCanvas(hex, cfg.face), hex);
      head.position.y = 1.73 + 0.55; parts.head = head; model.add(head);
      const base = capped(1.32, 0.62, false, logoCanvas(hex), hex);
      base.position.y = -1.63 - 0.31 - 0.04; parts.base = base; model.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(POST, POST, 3.6, 48), mat());
      post.position.y = 0.05; parts.post = post; model.add(post);
      Object.values(parts.rings).forEach(g => g.traverse(m => { if (m.material) m.material.color.set(hex); }));
    }
    // three separate rings, each turning on its own around the post
    RINGS.forEach(([k]) => {
      const was = parts.rings[k];
      if (was && was.userData.tex === cfg[k] && current && current.bodyColor === cfg.bodyColor) return;
      if (was) { model.remove(was); disposeObj(was); }
      const g = new THREE.Group(); g.userData.tex = cfg[k];
      ringGeometry(cfg[k], R, H, POST + 0.06).forEach(geo => g.add(new THREE.Mesh(geo, mat())));
      g.position.y = ringY[k]; g.rotation.y = was ? was.rotation.y : 0;
      parts.rings[k] = g; model.add(g);
    });
    current = Object.assign({}, cfg);
    draw();
  }

  /* view: drag to turn, buttons and arrow keys do the same; no endless motion */
  let rotY = -0.35, tilt = 0.08, dist = 13.5, near = false, spin = null, drag = null;
  const spinRing = { k: null, until: 0 };
  function resize() {
    const w = canvas.clientWidth || 400, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
  }
  function draw() {
    model.rotation.y = rotY;
    const d = near ? 8.2 : dist;
    camera.position.set(0, Math.sin(tilt) * d + (near ? 0.2 : 0.3), Math.cos(tilt) * d);
    camera.lookAt(0, near ? 0 : 0.1, 0);
    renderer.render(scene, camera);
  }
  function animate(t) {
    let more = false;
    if (spin) { const k = Math.min(1, (t - spin.t0) / spin.ms); rotY = spin.from + (spin.to - spin.from) * (1 - Math.pow(1 - k, 3)); if (k < 1) more = true; else spin = null; }
    if (spinRing.k && t < spinRing.until) { parts.rings[spinRing.k].rotation.y += 0.06; more = true; } else spinRing.k = null;
    draw();
    if (more) requestAnimationFrame(animate); else animating = false;
  }
  let animating = false;
  const kick = () => { if (!animating) { animating = true; requestAnimationFrame(animate); } };
  function turnTo(to, ms) { if (reduceMotion()) { rotY = to; draw(); return; } spin = { from: rotY, to, t0: performance.now(), ms: ms || 450 }; kick(); }
  function turn(d) { turnTo((spin ? spin.to : rotY) + d); }
  function showRing(k) { if (reduceMotion()) return; spinRing.k = k; spinRing.until = performance.now() + 900; kick(); }

  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, r: rotY, t: tilt }; canvas.setPointerCapture(e.pointerId); spin = null; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; rotY = drag.r + (e.clientX - drag.x) * 0.012; tilt = Math.max(-0.25, Math.min(0.6, drag.t + (e.clientY - drag.y) * 0.006)); draw(); });
  const end = () => { drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { turn(-Math.PI / 6); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { turn(Math.PI / 6); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { tilt = Math.min(0.6, tilt + 0.1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { tilt = Math.max(-0.25, tilt - 0.1); draw(); e.preventDefault(); }
  });
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();
  if (!reduceMotion()) { rotY = -Math.PI * 1.35; turnTo(-0.35, 1400); }   // one short turn in, then still
  return {
    build, turn, showRing,
    toggleNear() { near = !near; draw(); return near; },
    reset() { tilt = 0.08; near = false; turnTo(-0.35); },
    snapshot() { draw(); return canvas.toDataURL('image/png'); },
    destroy() { ro.disconnect(); disposeObj(model); renderer.dispose(); }
  };
}

/* ---------- the page part: choices, summary, demo order ---------- */
function ui(root, opts) {
  const saved = opts.suggest ? null : store.get('kiko_lite_config');   // coming from a match: start from its suggestion
  const cfg = Object.assign(suggestion(opts.suggest), opts.start || saved || {});
  cfg.product = PRODUCT; cfg.version = VERSION; cfg.orderMode = 'demo';
  const BACK = opts.backLabel || 'חזרה לתוצאות';
  const sugText = opts.suggest ? 'הצעה התחלתית לפי מה שבחרתם בהתאמה. אפשר לשנות הכול. זו לא המלצה טיפולית ולא אבחון.' : 'הצעה התחלתית – אפשר לשנות הכול.';
  const radio = (name, list, sel, extra) => list.map(o => `<label class="klite-opt"><input type="radio" name="${name}" value="${o.id}"${o.id === sel ? ' checked' : ''}><span>${extra(o)}${esc(o.name)}</span></label>`).join('');
  root.innerHTML = `
    <p class="klite-warn" role="note"><b aria-hidden="true">⚠️</b><span>${esc(WARNING)}</span></p>
    <div class="klite-grid">
      <div class="klite-view">
        <canvas class="klite-canvas" tabindex="0" role="img" aria-label="תצוגת תלת־ממד של KIKO Lite – הבחירות מפורטות בסיכום"></canvas>
        <div class="klite-ctrl">
          <button type="button" data-turn="-1" aria-label="סיבוב שמאלה">⟲</button>
          <button type="button" data-turn="1" aria-label="סיבוב ימינה">⟳</button>
          <button type="button" data-near aria-pressed="false">🔍 מקרוב</button>
          <button type="button" data-reset>↺ מבט רגיל</button>
        </div>
        <p class="klite-hint">גוררים כדי לסובב · או החצים במקלדת</p>
      </div>
      <div class="klite-panel">
        <p class="klite-sug">${esc(sugText)}</p>
        <h3 id="kl-c">צבע</h3>
        <fieldset class="klite-opts" aria-labelledby="kl-c"><legend>צבע</legend>${radio('kl-color', COLORS, cfg.bodyColor, o => `<i class="klite-sw" style="background:${o.hex}" aria-hidden="true"></i>`)}</fieldset>
        <h3 id="kl-f">פנים</h3>
        <fieldset class="klite-opts" aria-labelledby="kl-f"><legend>פנים</legend>${radio('kl-face', FACES, cfg.face, o => faceSVG(o.id))}</fieldset>
        <h3>הטבעות</h3>
        ${RINGS.map(([k, label]) => `<div class="klite-ring" role="radiogroup" aria-label="טבעת ${label}"><b>טבעת ${label}</b><div class="klite-opts">${radio('kl-' + k, TEXTURES, cfg[k], o => textureSVG(o.id))}</div></div>`).join('')}
        <p class="klite-fixed">ב־Lite הטבעות נבחרות לפני ההדפסה ומודפסות יחד עם הדמות – הן מסתובבות סביב העמוד, אבל אי אפשר להחליף אותן אחר כך. ב־KIKO המקורי מחליפים חלקים בכל זמן.</p>
        <div class="klite-order" id="klOrder"></div>
      </div>
    </div>`;
  const $ = s => root.querySelector(s);
  const canvas = $('.klite-canvas');
  const viewer = makeViewer(canvas, () => { canvas.replaceWith(Object.assign(document.createElement('div'), { className: 'klite-nogl', textContent: 'התצוגה בתלת־ממד לא נתמכת בדפדפן הזה. הבחירות שלכם מפורטות בסיכום.' })); });

  function summary() {
    const t = k => byId(TEXTURES, cfg[k]).name;
    return `
      <h3 style="margin-top:0">ה־KIKO Lite שלך</h3>
      <dl class="klite-sum">
        <dt>צבע</dt><dd>${esc(byId(COLORS, cfg.bodyColor).name)}</dd>
        <dt>פנים</dt><dd>${esc(byId(FACES, cfg.face).name)}</dd>
        <dt>טבעת עליונה</dt><dd>${esc(t('top'))}</dd>
        <dt>טבעת אמצעית</dt><dd>${esc(t('middle'))}</dd>
        <dt>טבעת תחתונה</dt><dd>${esc(t('bottom'))}</dd>
      </dl>
      <p class="klite-file">📄 בעתיד: קובץ דיגיטלי להדפסה עצמית בתלת־ממד – לא משלוח של דמות פיזית.</p>
      <div class="klite-price"><b>${PRICE_TEXT}</b><small>מחיר להמחשה בלבד · לא מחייב</small></div>
      <p class="klite-warn" style="margin:8px 0 12px"><b aria-hidden="true">⚠️</b><span>${esc(WARNING)}</span></p>
      <button type="button" class="klite-btn" id="klPlace">הזמנת הדגמה</button>
      <div class="klite-row"><button type="button" class="klite-btn ghost" data-close>${esc(BACK)}</button></div>`;
  }
  function confirm() {
    return `
      <div class="klite-done" role="status">
        <div class="big" aria-hidden="true">✓</div>
        <h3 tabindex="-1" id="klDoneH">הזמנת ההדגמה הושלמה. לא בוצע חיוב.</h3>
        <p class="klite-fixed">זו הדגמה בלבד: אין תשלום, אין הזמנה מחייבת ואין קובץ להורדה. התצורה נשמרה רק במכשיר הזה.</p>
      </div>
      <div class="klite-row"><button type="button" class="klite-btn ghost" id="klEdit">חזרה לעיצוב</button><button type="button" class="klite-btn ghost" data-close>${esc(BACK)}</button></div>`;
  }
  function showOrder() {
    $('#klOrder').innerHTML = summary();
    $('#klPlace').onclick = place;
    root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => opts.onClose && opts.onClose());
  }
  function place() {
    const order = Object.assign({}, cfg, { at: new Date().toISOString() });   // product ids only
    if (PAYMENT_PROVIDER) { /* future: PAYMENT_PROVIDER.start({ product: order.product, version: order.version, config: order }) */ }
    const list = store.get('kiko_lite_demo_orders') || []; list.push(order); store.set('kiko_lite_demo_orders', list.slice(-10));
    $('#klOrder').innerHTML = confirm();
    $('#klDoneH').focus();
    announce('הזמנת ההדגמה הושלמה. לא בוצע חיוב.');
    $('#klEdit').onclick = () => { showOrder(); $('#klPlace').focus(); };
    root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => opts.onClose && opts.onClose());
  }
  root.addEventListener('change', e => {
    const n = e.target.name; if (!n || !n.startsWith('kl-')) return;
    const key = n.slice(3), map = { color: 'bodyColor', face: 'face' };
    cfg[map[key] || key] = e.target.value;
    store.set('kiko_lite_config', cfg);
    if (viewer) { viewer.build(cfg); if (map[key] === undefined) viewer.showRing(key); }
    showOrder();
  });
  root.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => viewer && viewer.turn(+b.dataset.turn * Math.PI / 4));
  const nb = $('[data-near]'); if (nb) nb.onclick = () => { if (viewer) nb.setAttribute('aria-pressed', String(viewer.toggleNear())); };
  const rb = $('[data-reset]'); if (rb) rb.onclick = () => { if (viewer) { viewer.reset(); nb.setAttribute('aria-pressed', 'false'); } };
  if (viewer) viewer.build(cfg);
  store.set('kiko_lite_config', cfg);
  showOrder();
  return { cfg, viewer, destroy() { if (viewer) viewer.destroy(); } };
}

function addCSS() { if (document.getElementById('klite-css')) return; const s = document.createElement('style'); s.id = 'klite-css'; s.textContent = CSS; document.head.appendChild(s); }

/** inline, inside an element (lite.html) */
export function mount(el, opts = {}) { addCSS(); el.classList.add('klite'); return ui(el, opts); }

/** full-screen layer over the results; closing returns to them as they were */
export function open(opts = {}) {
  addCSS();
  const back = opts.returnTo || document.activeElement;
  const layer = document.createElement('div');
  layer.className = 'klite klite-overlay'; layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-labelledby', 'klTitle');
  layer.innerHTML = `<div class="klite-bar"><h2 id="klTitle" tabindex="-1">✨ KIKO Lite</h2><span class="klite-tag">אב־טיפוס · הדגמה</span><span class="sp"></span><button type="button" class="klite-x" data-close>✕ חזרה לתוצאות</button></div><div class="klite-wrap"></div>`;
  document.body.appendChild(layer);
  const others = [...document.body.children].filter(n => n !== layer && !n.classList.contains('k-sr'));
  others.forEach(n => n.setAttribute('inert', ''));
  document.documentElement.style.overflow = 'hidden';
  let inst = null;
  const close = () => {
    if (inst) inst.destroy();
    others.forEach(n => n.removeAttribute('inert'));
    document.documentElement.style.overflow = '';
    layer.remove();
    if (back && back.focus) back.focus();
    if (opts.onClose) opts.onClose();
  };
  inst = ui(layer.querySelector('.klite-wrap'), Object.assign({}, opts, { onClose: close }));
  layer.querySelector('.klite-bar [data-close]').onclick = close;
  layer.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;   // keep the keyboard inside the layer
    const f = [...layer.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"]),a[href]')].filter(x => x.offsetParent !== null && !(x.type === 'radio' && !x.checked));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });
  layer.querySelector('#klTitle').focus();
  // the language switch lives under the layer: keep the layer readable in the chosen language
  if (window.KikoI18n && KikoI18n.lang === 'en') { /* the page translator also watches the layer */ }
  return { close };
}

export default { open, mount, suggestion };
