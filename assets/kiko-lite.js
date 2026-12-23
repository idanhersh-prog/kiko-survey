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
export const PRODUCT = 'kiko-lite', VERSION = 'prototype-v03';
// only textures that have a matching 3D asset in the prototype model are offered
const TEXTURES = [
  { id: 'waves',   name: 'גלים',             note: 'פסים גליים ורכים' },
  { id: 'bumps',   name: 'בליטות מעוגלות',   note: 'בליטות עגולות ללחיצה' },
  { id: 'grooves', name: 'פסים אלכסוניים', note: 'פסים בולטים שעוקבים אחריהם באצבע' }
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
  const color = { green: 'olive', red: 'red', blue: 'blue' }[s.color] || 'olive';
  const face = { green: 'happy', red: 'excited', blue: 'calm' }[s.color] || 'happy';
  const third = TEXTURES.map(t => t.id).find(t => t !== first && t !== second);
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
  const eyes = id === 'excited' ? '<path d="M9 13l4 2.5-4 2.5M27 13l-4 2.5 4 2.5"/>' : id === 'calm' ? '<path d="M8 14q3 3 6 0M22 14q3 3 6 0"/>' : '<circle cx="11" cy="14" r="2.4" fill="#2b2522"/><circle cx="25" cy="14" r="2.4" fill="#2b2522"/>';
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
.klite-view{position:sticky;top:76px;background:#f1e7dc;border:1px solid var(--line);border-radius:28px;padding:10px 10px 14px}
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

/* ---------- 3D: a model built from the ids ----------
 * Sizes follow the print-in-place CAD, built from the original angry KIKO (1 unit = 10 mm): its Ø44 body as the base,
 * three Almond Shape rings (Ø44 to Ø46.4, textures to about Ø49) and its Ø44 head. Illustration only. */
const MM = 0.1;
function faceCanvas(bodyHex, face) {
  // the head wall is 138 mm round and 12.5 mm tall (2048 x 186 px); the front is the middle (u = 0.5)
  const c = document.createElement('canvas'); c.width = 2048; c.height = 186;
  const g = c.getContext('2d'), k = 2048 / (2 * Math.PI * 22);
  g.fillStyle = bodyHex; g.fillRect(0, 0, 2048, 186);
  g.save(); g.translate(1024, 0); g.strokeStyle = '#2b2522'; g.fillStyle = '#2b2522'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ey = 4.3 * k, ex = 6.2 * k, my = 9.2 * k;
  g.lineWidth = 0.85 * k;
  if (face === 'excited') {   // the original angry KIKO face: "> <" eyes and an open mouth, measured from its head file
    g.lineWidth = 0.85 * k;
    [-1, 1].forEach(s => { g.beginPath(); g.moveTo(s * -8.67 * k, 2.07 * k); g.lineTo(s * -3.17 * k, 4.9 * k); g.lineTo(s * -8.67 * k, 7.77 * k); g.stroke(); });
    g.beginPath(); g.moveTo(-2.23 * k, 10.43 * k); g.arc(0, 10.43 * k, 2.23 * k, 0, Math.PI); g.closePath(); g.fill();
  } else if (face === 'calm') {
    [-1, 1].forEach(s => { g.beginPath(); g.arc(s * ex, ey - 1.2 * k, 2 * k, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); });
    g.beginPath(); g.arc(0, my - 2.2 * k, 2.2 * k, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
  } else {   // the original KIKO happy face: closed eyes and a smile
    [-1, 1].forEach(s => { g.beginPath(); g.arc(s * ex, ey + 1 * k, 2.2 * k, 1.05 * Math.PI, 1.95 * Math.PI); g.stroke(); });
    g.beginPath(); g.arc(0, my - 2.7 * k, 2.7 * k, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function logoCanvas(bodyHex) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bodyHex; g.fillRect(0, 0, 2048, 64);
  g.fillStyle = '#f2e6cf'; g.font = '900 46px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('KIKO', 1024, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/* the almond ring: smooth almond curve plus a texture, as a radius (mm) at angle a and height z from the ring's lowest point, as in the CAD */
const BARREL_R = 22, BULGE = 1.2, PITCH = 19, RELIEF = 1.2;
const LOW_R = 1.5, TURN_R = BARREL_R - LOW_R * (1 - Math.SQRT1_2), TURN_Z = TURN_R - 13, LOW_MID = TURN_Z + LOW_R * Math.SQRT1_2;
const ROOF = PITCH - 0.7 + (BARREL_R - 13), TOP_END = ROOF - 0.6;   // the top is a 45 degree roof, parallel to the part above
const MID_Z = (LOW_MID + TOP_END) / 2, HALF_H = (TOP_END - LOW_MID) / 2;
const BAND_LO = LOW_MID + 0.3, BAND_HI = TOP_END - 0.5, BAND_H = BAND_HI - BAND_LO, BAND_MID = (BAND_LO + BAND_HI) / 2;
const zig = (v, p) => { const m = ((v % p) + p) % p; return Math.min(m, p - m); };
function radiusAt(id, a, z) {
  const turns = a / (2 * Math.PI), u = (z - MID_Z) / HALF_H;
  const almond = BARREL_R + BULGE * Math.max(0, 1 - u * u);
  let h;
  if (id === 'waves') h = RELIEF * (0.5 - 0.5 * Math.cos(2 * Math.PI * ((z - BAND_LO) / (BAND_H / 2) + 0.12 * Math.sin(6 * a))));
  else if (id === 'bumps') {
    const rz = z - BAND_MID - BAND_H / 4, row = Math.floor(rz / (BAND_H / 2) + 0.5);
    const du = zig(16 * turns + 0.5 * Math.abs(row), 1) * (2 * Math.PI * BARREL_R / 16), dv = zig(rz, BAND_H / 2);
    h = RELIEF * Math.max(0, 1 - (du * du + dv * dv) / 16);
  } else h = RELIEF * Math.max(0, 1 - zig(20 * turns + z / (2 * Math.PI * BARREL_R / 20), 1) / 0.35);
  return almond + Math.max(0, Math.min(h, 0.6 * (z - BAND_LO), 0.6 * (BAND_HI - z)));
}
const arcPts = (cx, cz, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
/* one ring: its whole cross-section turned around the post, with the almond curve and texture on the outside */
function ringGeometry(id) {
  const prof = [[11, 1], [12, 0], [13, 0], [TURN_R, TURN_Z], ...arcPts(BARREL_R - LOW_R, LOW_MID, LOW_R, -45, 0, 4).slice(1)];
  const steps = 64;
  for (let j = 1; j < steps; j++) prof.push([null, LOW_MID + (TOP_END - LOW_MID) * j / steps]);
  prof.push([BARREL_R, TOP_END], [BARREL_R - 0.15, ROOF - 0.25], [BARREL_R - 0.45, ROOF - 0.45], [16.5, ROOF - (BARREL_R - 16.5)], [16.5, PITCH - 3.3 + 3.5], [11, PITCH - 5.3], [11, 1]);
  const radial = 220, pos = [], idx = [];
  for (let j = 0; j < prof.length; j++) {
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2, [r0, z] = prof[j];
      const r = r0 === null ? radiusAt(id, a, z) : r0;
      pos.push(Math.sin(a) * r * MM, z * MM, Math.cos(a) * r * MM);
    }
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < radial; i++) {
    const p = j * (radial + 1) + i, q = p + radial + 1;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
/* a solid of revolution from (r, z) points in mm */
function lathe(pts, hex) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(0.001, r) * MM, z * MM)), 200), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; return m;
}
/* the fixed body: the original angry KIKO body as the base, the post, and the original rounded head with its face */
const Z0 = 20.4, HEAD_Z = Z0 + 3 * PITCH;
function bodyGroup(hex, face) {
  const g = new THREE.Group();
  // base: the original body, Ø44 and 27.5 tall, with a 45 degree roof under the bottom ring and the logo on its front
  g.add(lathe([[0, 25.1], [19, 25.1], [21.55, 27.65], [21.85, 27.85], [22, 27.5], ...arcPts(18, 4.06, 4, 0, -45, 4).slice(1), [19.6, 0], [0, 0]], hex));
  const logo = new THREE.Mesh(new THREE.CylinderGeometry(22.01 * MM, 22.01 * MM, 6 * MM, 200, 1, true, Math.PI, Math.PI * 2), new THREE.MeshStandardMaterial({ map: logoCanvas(hex), roughness: 0.6 }));
  logo.position.y = 9.4 * MM; g.add(logo);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(10.6 * MM, 10.6 * MM, (HEAD_Z - 24) * MM, 48), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 })); post.position.y = (24 + HEAD_Z) / 2 * MM; g.add(post);
  // head: a small round into a 45 degree underside, a 15 mm wall with the face, and a 7.5 mm round top
  const hz = HEAD_Z, hTurn = 22 - 1.5 * (1 - Math.SQRT1_2), hMid = hz + hTurn - 13 + 1.5 * Math.SQRT1_2, hTop = hMid + 15;
  g.add(lathe([[11, hz + 4.8], [17, hz + 4], [hTurn, hz + hTurn - 13], ...arcPts(20.5, hMid, 1.5, -45, 0, 3).slice(1), [22, hMid + 2.5]], hex));
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(22 * MM, 22 * MM, 12.5 * MM, 200, 1, true, Math.PI, Math.PI * 2), new THREE.MeshStandardMaterial({ map: faceCanvas(hex, face), roughness: 0.6 }));
  wall.position.y = (hMid + 2.5 + 6.25) * MM; g.add(wall);
  g.add(lathe([...arcPts(14.5, hTop, 7.5, 0, 90, 10), [0, hTop + 7.5]], hex));
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

/* ---------- the playroom around the model: original, simple shapes ---------- */
function plankTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#d8b88f', '#d2b087', '#dcbf98', '#cfab80'][i % 4]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(120,80,40,.18)'; g.fillRect(0, i * 64, 512, 2); g.fillRect((i * 173) % 512, i * 64, 2, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.anisotropy = 4; return t;
}
function playroom(scene) {
  const room = new THREE.Group();
  const mat = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(16, 64), mat(0xf3dccb, 0.95));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.02; rug.receiveShadow = true; room.add(rug);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(160, 70), mat(0xefe4d6)); back.position.set(0, 35, -36); back.receiveShadow = true; room.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), mat(0xdfe9ef)); side.rotation.y = Math.PI / 2; side.position.set(-48, 35, 10); room.add(side);
  const art = (x, y, w, h, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(color, 0.9)); m.position.set(x, y, -35.9); room.add(m); };
  art(-10, 26, 9, 7, 0x8fb3d9); art(4, 30, 7, 9, 0xe9a4a0); art(16, 24, 8, 6, 0xb8d8a8);
  // a teddy bear sitting on the floor (plain spheres)
  const fur = mat(0xb07a45, 0.95), light = mat(0xe2c09a, 0.95), dark = mat(0x3a2a20, 0.5);
  const bear = new THREE.Group();
  const ball = (r, x, y, z, m, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; bear.add(o); return o; };
  ball(6, 0, 6, 0, fur, 1, 1.1, 0.9);              // body
  ball(3.2, 0, 6, 4.2, light, 1, 1.1, 0.5);        // tummy
  ball(4.6, 0, 15, 0.4, fur);                      // head
  ball(1.7, -3.5, 18.6, 0, fur); ball(1.7, 3.5, 18.6, 0, fur);   // ears
  ball(1.9, 0, 14, 4.2, light, 1, 0.8, 0.8);       // muzzle
  ball(0.6, 0, 14.8, 5.6, dark); ball(0.5, -1.7, 16.2, 4, dark); ball(0.5, 1.7, 16.2, 4, dark);
  ball(2.2, -6, 8, 1.5, fur, 1, 1.6, 1); ball(2.2, 6, 8, 1.5, fur, 1, 1.6, 1);   // arms
  ball(2.6, -3.6, 2, 4.2, fur, 1, 0.9, 1.5); ball(2.6, 3.6, 2, 4.2, fur, 1, 0.9, 1.5);   // legs
  bear.position.set(-14, 0, -24); bear.rotation.y = 0.35; room.add(bear);
  // blocks and a ball
  const box = (s, x, z, ry, color) => { const o = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat(color, 0.7)); o.position.set(x, s / 2, z); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; room.add(o); };
  box(3.4, 8, -4, 0.35, 0xf2c14e); box(3.4, 11.5, -7.5, -0.2, 0x6fa8dc); box(3, 9.6, -5.8, 0.7, 0xe56b5d);
  const toyBall = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 20), mat(0xd9483b, 0.5)); toyBall.position.set(18, 3.2, -16); toyBall.castShadow = true; room.add(toyBall);
  scene.add(room);
  return room;
}

function makeViewer(canvas, onFail) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); }
  catch (e) { onFail(); return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1e7dc);
  scene.fog = new THREE.Fog(0xf1e7dc, 60, 120);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);
  scene.add(new THREE.HemisphereLight(0xfff6ec, 0x9a7a60, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(14, 30, 22);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2c8, 0.7); rim.position.set(-20, 12, -14); scene.add(rim);
  playroom(scene);
  const model = new THREE.Group(); scene.add(model);
  const CY = 5.4;   // middle of the 110 mm toy

  const ringY = { bottom: Z0 * MM, middle: (Z0 + PITCH) * MM, top: (Z0 + 2 * PITCH) * MM };
  let parts = { rings: {} }, current = null;
  const disposeObj = o => { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };

  function build(cfg) {
    const hex = byId(COLORS, cfg.bodyColor).hex;
    const mat = () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6, metalness: 0.02 });
    if (!current || current.bodyColor !== cfg.bodyColor || current.face !== cfg.face) {
      if (parts.body) { model.remove(parts.body); disposeObj(parts.body); }
      // one fixed body, printed as one piece: base, post and head
      parts.body = bodyGroup(hex, cfg.face); model.add(parts.body);
      Object.values(parts.rings).forEach(g => g.traverse(m => { if (m.material) m.material.color.set(hex); }));
    }
    // three separate rings, each turning on its own around the post
    RINGS.forEach(([k]) => {
      const was = parts.rings[k];
      if (was && was.userData.tex === cfg[k] && current && current.bodyColor === cfg.bodyColor) return;
      if (was) { model.remove(was); disposeObj(was); }
      const g = new THREE.Group(); g.userData.tex = cfg[k]; g.userData.ring = k;
      const m = new THREE.Mesh(ringGeometry(cfg[k]), mat()); m.castShadow = true; m.receiveShadow = true; m.userData.ring = k; g.add(m);
      g.position.y = ringY[k]; g.rotation.y = was ? was.rotation.y : 0;
      parts.rings[k] = g; model.add(g);
    });
    current = Object.assign({}, cfg);
    draw();
  }

  /* view: drag the toy to turn it, drag a ring to roll it; buttons and arrow keys too; no endless motion */
  let rotY = -0.35, tilt = 0.16, near = false, spin = null, drag = null;
  const ringSpin = {};   // ring key -> { v } (radians per frame), slowed by friction
  const queue = [];      // ring turns asked for by buttons
  function resize() {
    const w = canvas.clientWidth || 400, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
  }
  function draw() {
    model.rotation.y = rotY;
    const d = (near ? 24 : 40) / Math.min(1, Math.max(0.62, camera.aspect));
    camera.position.set(0, CY + Math.sin(tilt) * d, Math.cos(tilt) * d);
    camera.lookAt(0, near ? CY + 1.4 : CY + 0.8, 0);
    renderer.render(scene, camera);
  }
  function animate(t) {
    let more = false;
    if (spin) { const k = Math.min(1, (t - spin.t0) / spin.ms); rotY = spin.from + (spin.to - spin.from) * (1 - Math.pow(1 - k, 3)); if (k < 1) more = true; else spin = null; }
    for (const k in ringSpin) {
      const s = ringSpin[k], g = parts.rings[k]; if (!g) { delete ringSpin[k]; continue; }
      if (s.to !== undefined) {   // a button turn with ease-out
        const p = Math.min(1, (t - s.t0) / s.ms); g.rotation.y = s.from + (s.to - s.from) * (1 - Math.pow(1 - p, 3));
        if (p < 1) more = true; else delete ringSpin[k];
      } else {                    // let go after a drag: slows down by itself
        g.rotation.y += s.v; s.v *= 0.95;
        if (Math.abs(s.v) > 0.0015) more = true; else delete ringSpin[k];
      }
    }
    if (!more && queue.length) { queue.shift()(); more = true; }
    draw();
    if (more) requestAnimationFrame(animate); else animating = false;
  }
  let animating = false;
  const kick = () => { if (!animating) { animating = true; requestAnimationFrame(animate); } };
  function turnTo(to, ms) { if (reduceMotion()) { rotY = to; draw(); return; } spin = { from: rotY, to, t0: performance.now(), ms: ms || 450 }; kick(); }
  function turn(d) { turnTo((spin ? spin.to : rotY) + d); }
  function turnRing(k, by, ms) {
    const g = parts.rings[k]; if (!g) return;
    if (reduceMotion()) { g.rotation.y += by; draw(); return; }
    ringSpin[k] = { from: g.rotation.y, to: g.rotation.y + by, t0: performance.now(), ms: ms || 1200 }; kick();
  }
  function showRing(k) { turnRing(k, Math.PI / 2, 900); }
  function spinAll() {
    if (reduceMotion()) { turnRing('top', Math.PI / 3); turnRing('middle', -Math.PI / 3); turnRing('bottom', Math.PI / 6); return; }
    queue.push(() => turnRing('top', Math.PI * 2, 1500), () => turnRing('middle', -Math.PI * 2, 1500), () => turnRing('bottom', Math.PI, 1200));
    kick();
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function ringAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(Object.values(parts.rings), true);
    return hits.length ? hits[0].object.userData.ring : null;
  }
  canvas.addEventListener('pointerdown', e => {
    const k = ringAt(e);
    drag = { x: e.clientX, y: e.clientY, r: rotY, t: tilt, ring: k, start: k ? parts.rings[k].rotation.y : 0, lastX: e.clientX, v: 0 };
    if (k) delete ringSpin[k];
    canvas.setPointerCapture(e.pointerId); spin = null;
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { canvas.style.cursor = ringAt(e) ? 'ew-resize' : 'grab'; return; }
    if (drag.ring) { parts.rings[drag.ring].rotation.y = drag.start + (e.clientX - drag.x) * 0.02; drag.v = (e.clientX - drag.lastX) * 0.02; drag.lastX = e.clientX; draw(); return; }
    rotY = drag.r + (e.clientX - drag.x) * 0.012; tilt = Math.max(-0.1, Math.min(0.75, drag.t + (e.clientY - drag.y) * 0.006)); draw();
  });
  const end = () => {
    if (drag && drag.ring && Math.abs(drag.v) > 0.004 && !reduceMotion()) { ringSpin[drag.ring] = { v: Math.max(-0.35, Math.min(0.35, drag.v)) }; kick(); }
    drag = null;
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { turn(-Math.PI / 6); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { turn(Math.PI / 6); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { tilt = Math.min(0.75, tilt + 0.1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { tilt = Math.max(-0.1, tilt - 0.1); draw(); e.preventDefault(); }
  });
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();
  if (!reduceMotion()) { rotY = -Math.PI * 1.35; turnTo(-0.35, 1400); }   // one short turn in, then still
  return {
    build, turn, showRing, spinAll,
    toggleNear() { near = !near; draw(); return near; },
    reset() { tilt = 0.16; near = false; turnTo(-0.35); },
    snapshot() { draw(); return canvas.toDataURL('image/png'); },
    destroy() { ro.disconnect(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); renderer.dispose(); }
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
        <canvas class="klite-canvas" tabindex="0" role="img" aria-label="תצוגת תלת־ממד של KIKO Lite בחדר משחקים – הבחירות מפורטות בסיכום"></canvas>
        <div class="klite-ctrl">
          <button type="button" data-turn="-1" aria-label="סיבוב שמאלה">⟲</button>
          <button type="button" data-turn="1" aria-label="סיבוב ימינה">⟳</button>
          <button type="button" data-near aria-pressed="false">🔍 מקרוב</button>
          <button type="button" data-reset>↺ מבט רגיל</button>
          <button type="button" data-spin>🌀 סובבו את הטבעות</button>
        </div>
        <p class="klite-hint">גוררים את הדמות כדי לסובב אותה · גוררים טבעת כדי לגלגל אותה · או החצים במקלדת</p>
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
  const sb = $('[data-spin]'); if (sb) sb.onclick = () => viewer && viewer.spinAll();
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
