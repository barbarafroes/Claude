import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------- base ----------
export const W = 360, H = 640, DUR = 12;
// troque aqui as duas cores principais
const PAL = { bg: '#EFA6BD', red: '#12814A', lime: '#B9E04E', pink: '#F6C9D6', rosa: '#E0527F', paper: '#F1EBED', ink: '#1C1A1B', beige: '#CFC6B0', skin: '#B9785A' };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(PAL.bg);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.38;
const cam = new THREE.PerspectiveCamera(20, W / H, 0.1, 40);

// ---------- texturas procedurais ----------
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t;
}
function noise(g, w, h, amt) {
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * amt; for (let k = 0; k < 3; k++) d.data[i + k] += n; }
  g.putImageData(d, 0, 0);
}
function blotch(g, w, h, n, col, r) { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, q = r * (.4 + rnd()); const a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, col); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); } }
function asterisk(g, x, y, r, w, col) { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } }
function folds(g, w, h, n, dark, light) {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, l = h * (.12 + rnd() * .25), k = (rnd() - .5) * w * .15;
    for (const [o, c] of [[0, dark], [1.5, light]]) { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + k + o, y + l / 2, x + k * .3 + o, y + l); g.stroke(); } }
}
const T = {
  tee: tex(256, 128, (g, w, h) => {
    g.fillStyle = '#D6CECC'; g.fillRect(0, 0, w, h); folds(g, w, h, 34, 'rgba(110,85,95,.22)', 'rgba(255,255,255,.55)');
    const s = g.createLinearGradient(0, h * .6, 0, h); s.addColorStop(0, 'rgba(90,60,70,0)'); s.addColorStop(1, 'rgba(90,60,70,.35)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    asterisk(g, 128, 56, 21, 10, PAL.red); g.fillStyle = 'rgba(80,60,70,.35)'; g.fillRect(0, h - 5, w, 1); noise(g, w, h, 16);
  }),
  sleeve: tex(64, 32, (g, w, h) => { g.fillStyle = '#D6CECC'; g.fillRect(0, 0, w, h); folds(g, w, h, 9, 'rgba(110,85,95,.28)', 'rgba(255,255,255,.5)'); g.fillStyle = PAL.red; g.fillRect(0, h - 4, w, 2); noise(g, w, h, 16); }),
  denim: tex(96, 128, (g, w, h) => {
    g.fillStyle = '#3A3D4A'; g.fillRect(0, 0, w, h); blotch(g, w, h, 9, 'rgba(150,160,185,.32)', 30); folds(g, w, h, 20, 'rgba(10,10,18,.5)', 'rgba(170,180,205,.25)');
    g.fillStyle = 'rgba(205,150,90,.75)'; for (let y = 0; y < h; y += 3) { g.fillRect(24, y, 1, 2); g.fillRect(72, y, 1, 2); } noise(g, w, h, 26);
  }),
  skin: tex(32, 64, (g, w, h) => { g.fillStyle = PAL.skin; g.fillRect(0, 0, w, h); blotch(g, w, h, 6, 'rgba(120,55,40,.22)', 14); noise(g, w, h, 12); }),
  hair: tex(64, 64, (g, w, h) => {
    g.fillStyle = '#2A1815'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.strokeStyle = ['#120A0A', '#4A2A20', '#6A3D2B', '#1D100E'][i % 4]; g.lineWidth = 1 + (i % 2); g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, rnd() * 6, rnd() * 6 + 3); g.stroke(); } noise(g, w, h, 14);
  }, [2, 2]),
  face: tex(256, 128, (g, w, h) => {
    g.fillStyle = PAL.skin; g.fillRect(0, 0, w, h); const X = 128;
    for (const s of [-1, 1]) { const q = g.createRadialGradient(X + s * 27, 84, 0, X + s * 27, 84, 17); q.addColorStop(0, 'rgba(222,72,92,.5)'); q.addColorStop(1, 'rgba(222,72,92,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    let q = g.createLinearGradient(0, 108, 0, h); q.addColorStop(0, 'rgba(80,35,25,0)'); q.addColorStop(1, 'rgba(80,35,25,.55)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,205,170,.35)'; g.fillRect(X - 2, 52, 4, 24); g.fillStyle = 'rgba(80,30,25,.4)'; g.fillRect(X - 9, 88, 18, 2);
    for (const s of [-1, 1]) { g.fillStyle = '#2A1512'; for (let i = 0; i < 24; i++) { const y = 44 - Math.sin(i / 23 * 2.5) * 5 + i * .1, k = i < 16 ? 4 : 3; g.fillRect(X + s * (11 + i) - .5, Math.round(y), 1.5, k); }
      g.fillStyle = '#F3E6DF'; g.fillRect(X + s * 23 - 8, 55, 16, 6); g.fillStyle = '#23110E'; g.fillRect(X + s * 23 - 3, 54, 7, 7); g.fillRect(X + s * 23 - 10, 52, 20, 3); }
    g.fillStyle = '#8E2B4A'; g.beginPath(); g.moveTo(X - 17, 101); g.lineTo(X - 5, 96); g.lineTo(X, 98); g.lineTo(X + 5, 96); g.lineTo(X + 17, 100); g.lineTo(X + 17, 102); g.fill();
    g.fillStyle = '#C9466B'; g.beginPath(); g.moveTo(X - 16, 101); g.lineTo(X + 17, 101); g.lineTo(X + 7, 108); g.lineTo(X - 7, 108); g.fill();
    g.fillStyle = '#4A1528'; g.fillRect(X - 16, 101, 32, 1); g.fillRect(X + 16, 99, 3, 2); g.fillStyle = 'rgba(255,205,215,.75)'; g.fillRect(X - 4, 103, 7, 2); g.fillStyle = 'rgba(70,25,20,.8)'; g.fillRect(X + 26, 94, 2, 2); noise(g, w, h, 11);
  }),
  plastic: tex(64, 64, (g, w, h) => { g.fillStyle = PAL.beige; g.fillRect(0, 0, w, h); blotch(g, w, h, 8, 'rgba(120,95,50,.22)', 18); noise(g, w, h, 18); }),
  crtBack: tex(128, 96, (g, w, h) => {
    g.fillStyle = '#BDB49D'; g.fillRect(0, 0, w, h); g.fillStyle = '#4B463C'; for (let y = 8; y < 44; y += 5) for (const x of [10, 68]) g.fillRect(x, y, 50, 2);
    g.fillStyle = '#E6E0D0'; g.fillRect(12, 54, 40, 22); g.fillStyle = '#6d675a'; for (let y = 58; y < 74; y += 4) g.fillRect(15, y, 20 + rnd() * 14, 1); g.fillStyle = '#222'; g.fillRect(88, 58, 24, 16); g.fillStyle = '#8b8577'; g.fillRect(93, 63, 3, 6); g.fillRect(104, 63, 3, 6); noise(g, w, h, 16);
  }),
  vents: tex(64, 64, (g, w, h) => { g.fillStyle = '#C6BDA6'; g.fillRect(0, 0, w, h); g.fillStyle = '#5A5447'; for (let y = 8; y < 34; y += 5) g.fillRect(12, y, 40, 2); noise(g, w, h, 16); }),
  tower: tex(64, 128, (g, w, h) => {
    g.fillStyle = PAL.beige; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2826'; g.fillRect(6, 6, 22, 32); g.fillStyle = '#8d8778'; g.beginPath(); g.arc(17, 22, 9, 0, 7); g.fill(); g.fillStyle = '#2a2826'; g.beginPath(); g.arc(17, 22, 3, 0, 7); g.fill();
    ['#7A5BA8', '#3E8A6B', '#E0527F', '#3B62A8', '#D9A93B'].forEach((c, i) => { g.fillStyle = c; g.fillRect(8, 48 + i * 7, 12, 4); });
    for (let y = 58; y < 120; y += 9) { g.fillStyle = '#8f8875'; g.fillRect(28, y, 30, 6); g.fillStyle = '#3a372f'; g.fillRect(31, y + 2, 18, 2); } noise(g, w, h, 16);
  }),
  desk: tex(128, 64, (g, w, h) => { g.fillStyle = '#D3BDBC'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rnd() > .5 ? '236,214,212' : '165,120,132'},${rnd() * .3})`; g.fillRect(0, y, w, 1); } noise(g, w, h, 14); }),
  keys: tex(96, 32, (g, w, h) => { g.fillStyle = '#A79F8B'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 15; x++) { if (y == 4 && x > 4 && x < 10) continue; g.fillStyle = (x * 7 + y * 3) % 11 == 0 ? '#8F8875' : '#E9E3D2'; g.fillRect(3 + x * 6, 2 + y * 6, 5, 5); } g.fillStyle = '#E9E3D2'; g.fillRect(33, 26, 29, 5); g.fillStyle = PAL.red; g.fillRect(3, 2, 5, 5); }),
  can: tex(64, 48, (g, w, h) => { g.fillStyle = '#D93F72'; g.fillRect(0, 0, w, h); g.fillStyle = '#F1EBED'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(20, 14, 40, 44, 64, 24); g.lineTo(64, 31); g.bezierCurveTo(40, 50, 20, 22, 0, 37); g.fill(); asterisk(g, 32, 12, 7, 3, '#F1EBED'); asterisk(g, 0, 12, 7, 3, '#F1EBED'); g.fillStyle = '#c9c9cc'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); }),
  mag: [0, 1, 2].map(k => tex(64, 84, (g, w, h) => {
    const [a, b, c] = [[PAL.pink, PAL.red, PAL.rosa], [PAL.red, PAL.lime, PAL.paper], [PAL.rosa, PAL.paper, PAL.lime]][k]; g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.fillStyle = b; if (k == 0) { g.beginPath(); g.arc(32, 50, 23, 0, 7); g.fill(); asterisk(g, 32, 50, 15, 7, a); } else if (k == 1) { for (let i = 0; i < 6; i++) g.fillRect(6 + i * 9, 34 + i * 6, 8, 44 - i * 6); } else for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) g.fillRect(6 + x * 10, 28 + y * 10, 10, 10);
    g.fillStyle = c; for (let i = 0; i < 5; i++) g.fillRect(6 + i * 11, 6, 8, 13); g.fillRect(6, 22, 36, 2); noise(g, w, h, 14);
  })),
  cd: tex(64, 64, (g, w, h) => { const q = g.createConicGradient(0, 32, 32); ['#dfe3ea', '#f3c9dc', '#cfe8dc', '#f6f6f8', '#c9d2ee', '#dfe3ea'].forEach((c, i) => q.addColorStop(i / 5, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#6c6c74'; g.beginPath(); g.arc(32, 32, 8, 0, 7); g.fill(); g.fillStyle = PAL.ink; g.beginPath(); g.arc(32, 32, 4, 0, 7); g.fill(); asterisk(g, 32, 14, 6, 2, PAL.red); }),
};
// roughness map da mesa: manchas polidas x foscas
const deskRough = tex(64, 32, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); blotch(g, w, h, 12, 'rgba(30,30,30,.6)', 12); noise(g, w, h, 40); }); deskRough.colorSpace = THREE.NoColorSpace;

// ---------- materiais (com "vertex snapping" de PS1) ----------
function mat(o = {}, phys) {
  const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: .85, metalness: 0, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec2 gr = vec2(${W}.,${H}.)*.5; gl_Position.xy = floor(gl_Position.xy/gl_Position.w*gr+.5)/gr*gl_Position.w;`); };
  return m;
}
const M = {
  tee: mat({ map: T.tee }), sleeve: mat({ map: T.sleeve }), denim: mat({ map: T.denim }), skin: mat({ map: T.skin, roughness: .62 }), face: mat({ map: T.face, roughness: .6 }),
  hair: mat({ map: T.hair, roughness: .55, flatShading: true }), plastic: mat({ map: T.plastic, roughness: .6, flatShading: true }), crtBack: mat({ map: T.crtBack }), vents: mat({ map: T.vents }), tower: mat({ map: T.tower }),
  desk: mat({ map: T.desk, roughness: 1, roughnessMap: deskRough, flatShading: true }), keys: mat({ map: T.keys }), ink: mat({ color: '#0E6238', roughness: .7, flatShading: true }),
  chrome: mat({ color: '#D5D8DE', metalness: .9, roughness: .25, flatShading: true }), pad: mat({ color: '#2a2628', roughness: .9, flatShading: true }),
  redGloss: mat({ color: '#14914F', roughness: .4, clearcoat: 1, clearcoatRoughness: .12, flatShading: true }, true), can: mat({ map: T.can, roughness: .35, metalness: .2, clearcoat: 1, clearcoatRoughness: .08 }, true),
  lens: mat({ color: '#7FD62E', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, emissive: '#2c6a08', emissiveIntensity: .5 }, true),
  white: mat({ color: '#DDD5D2', roughness: .5, flatShading: true }), mug: mat({ color: PAL.pink, roughness: .3, clearcoat: 1, flatShading: true }, true), cd: mat({ map: T.cd, metalness: .35, roughness: .2 }), seat: mat({ color: '#2B272A', flatShading: true }),
};

// ---------- geometria procedural: loft de anéis ----------
// anel: { c, x (meia-largura), z (meia-profundidade) }; costas = u0, frente = u.5
function loftGeo(nr, seg) {
  const g = new THREE.BufferGeometry(), idx = [], uv = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j <= seg; j++) uv.push(j / seg, 1 - i / (nr - 1));
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nr * (seg + 1) * 3), 3)); return g;
}
function setLoft(g, rings, seg, sq = 1) {
  const p = g.attributes.position; let k = 0;
  for (let ri = 0; ri < rings.length; ri++) for (let j = 0; j <= seg; j++) { const r = rings[ri];
    const a = (j % seg) / seg * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), f = v => Math.abs(v) < 1e-6 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), sq), s = -f(S), c = -f(C), w = r.w ? 1 + r.w * Math.sin((j % seg) * 2.4 + ri * 1.7) : 1;
    p.setXYZ(k++, r.c.x + (r.x.x * s + r.z.x * c) * w, r.c.y + (r.x.y * s + r.z.y * c) * w, r.c.z + (r.x.z * s + r.z.z * c) * w);
  }
  p.needsUpdate = true; g.computeVertexNormals(); const n = g.attributes.normal, A = V(), B = V();
  for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg; A.fromBufferAttribute(n, a); B.fromBufferAttribute(n, b); A.add(B).normalize(); n.setXYZ(a, A.x, A.y, A.z); n.setXYZ(b, A.x, A.y, A.z); }
  g.computeBoundingSphere(); return g;
}
const add = (parent, geo, m, p, r, s) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
const ring = (y, w, d, z = 0, x = 0, k = 0) => ({ c: V(x, y, z), x: V(w, 0, 0), z: V(0, 0, d), w: k });
const loft = (parent, rings, seg, m, sq) => add(parent, setLoft(loftGeo(rings.length, seg), rings, seg, sq), m);
// tubo que segue juntas (refeito a cada quadro)
class Limb {
  constructor(parent, n, seg, m, side, flip) { this.flip = flip; this.n = n; this.seg = seg; this.geo = loftGeo(n, seg); this.side = side || V(1, 0, 0); add(parent, this.geo, m); }
  set(pts, rad) { const R = []; for (let i = 0; i < pts.length; i++) { const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(); const x = this.side.clone().addScaledVector(d, -this.side.dot(d)).normalize(), z = V().crossVectors(x, d).normalize(); if (this.flip) z.negate(); const r = rad[i], a = r.length ? r[0] : r, b = r.length ? r[1] : r; R.push({ c: pts[i], x: x.multiplyScalar(a), z: z.multiplyScalar(b), w: r[2] || 0 }); } setLoft(this.geo, R, this.seg); }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- cenário ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: '#7a1238', opacity: .4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
function blob(x, z, w, d, o) { const t = tex(32, 32, (g) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(110,14,50,1)'); q.addColorStop(1, 'rgba(110,14,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .003, z); scene.add(m); return m; }
const DT = .74, desk = new THREE.Group(); scene.add(desk);
add(desk, box(1.46, .05, .74), M.desk, [-.08, DT - .025, .33]);
for (const [x, z] of [[-.75, .02], [.59, .02], [-.75, .64], [.59, .64]]) { add(desk, box(.075, DT - .05, .075), M.ink, [x, (DT - .05) / 2, z]); blob(x, z, .24, .24, .6); }
// monitor CRT
const crt = new THREE.Group(); crt.position.set(-.45, DT, .37); crt.rotation.y = .2; scene.add(crt);
const zr = (z, w, h, y) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
loft(crt, [zr(-.17, .001, .001, .25), zr(-.17, .205, .17, .25), zr(-.08, .21, .175, .25), zr(-.07, .195, .16, .25), zr(.06, .185, .15, .25), zr(.19, .125, .105, .235), zr(.21, .12, .10, .235), zr(.21, .001, .001, .235)], 8, M.plastic, .001);
add(crt, new THREE.PlaneGeometry(.225, .185), M.crtBack, [0, .235, .213]);
for (const s of [-1, 1]) add(crt, new THREE.PlaneGeometry(.11, .15), M.vents, [s * .1915, .25, -.005], [0, s * (Math.PI / 2 - .077), 0]);
loft(crt, [ring(.09, .07, .07), ring(.03, .08, .08), ring(.028, .14, .13), ring(0, .15, .14)], 8, M.plastic);
const scr = document.createElement('canvas'); scr.width = 160; scr.height = 120; const sg = scr.getContext('2d'); const scrT = new THREE.CanvasTexture(scr); scrT.colorSpace = THREE.SRGBColorSpace; scrT.magFilter = scrT.minFilter = THREE.NearestFilter; scrT.generateMipmaps = false;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(.335, .262), new THREE.MeshBasicMaterial({ map: scrT })); screen.position.set(0, .258, -.174); screen.rotation.y = Math.PI; crt.add(screen);
add(crt, box(.36, .012, .012), M.ink, [0, .12, -.174]); add(crt, box(.36, .012, .012), M.ink, [0, .395, -.174]); for (const s of [-1, 1]) add(crt, box(.012, .287, .012), M.ink, [s * .174, .258, -.174]);
add(crt, new THREE.PlaneGeometry(.075, .075), mat({ map: tex(32, 32, g => { g.fillStyle = PAL.rosa; g.fillRect(0, 0, 32, 32); asterisk(g, 16, 16, 11, 5, PAL.paper); }) }), [.1735, .27, .1], [0, 0, 0]).rotation.set(0, 1.03, .15);
const cac = new THREE.Group(); cac.position.set(.05, .41, -.02); crt.add(cac); { const G = mat({ color: '#1D9A55', flatShading: true, roughness: .8 }), P = mat({ color: PAL.rosa, flatShading: true });
  loft(cac, [ring(.07, .045, .045), ring(.055, .047, .047), ring(.05, .04, .04), ring(0, .03, .03)], 8, P); loft(cac, [ring(.195, .001, .001), ring(.185, .02, .02), ring(.13, .032, .032, 0, 0, .12), ring(.065, .028, .028, 0, 0, .12)], 8, G);
  for (const s of [-1, 1]) { add(cac, box(.035, .018, .018), G, [s * .04, .115 + s * .015, 0]); loft(cac, [ring(.17 + s * .02, .001, .001, 0, s * .055), ring(.16 + s * .02, .012, .012, 0, s * .055), ring(.108 + s * .015, .013, .013, 0, s * .055)], 6, G); }
  for (let i = 0; i < 5; i++) add(cac, box(.012, .008, .024), P, [Math.sin(i * 1.257) * .013, .197, Math.cos(i * 1.257) * .013], [0, i * 1.257, 0]); }
// gabinete no chão
const tow = new THREE.Group(); tow.position.set(-.5, 0, .3); tow.rotation.y = .12; scene.add(tow); add(tow, box(.2, .43, .4), M.plastic, [0, .225, 0]); add(tow, new THREE.PlaneGeometry(.19, .41), M.tower, [0, .225, .203]); add(tow, new THREE.PlaneGeometry(.24, .26), M.vents, [.102, .23, .02], [0, Math.PI / 2, 0]); blob(-.5, .3, .5, .7, .75);
// teclado, mouse
const kb = new THREE.Group(); kb.position.set(-.25, DT, .1); kb.rotation.y = .2; scene.add(kb); add(kb, box(.37, .022, .14), M.plastic, [0, .013, 0]); add(kb, new THREE.PlaneGeometry(.35, .125), M.keys, [0, .026, 0], [-Math.PI / 2, 0, Math.PI]);
const mouse = new THREE.Group(); scene.add(mouse); loft(mouse, [ring(.034, .001, .001, .0), ring(.033, .018, .03), ring(.018, .031, .05), ring(0, .033, .053)], 8, M.plastic); add(scene, box(.23, .006, .2), M.redGloss, [.13, DT + .003, .12]);
const curve = new THREE.CatmullRomCurve3([V(.14, DT + .012, .18), V(.12, DT + .008, .3), V(-.05, DT + .008, .28), V(-.22, DT + .01, .36)]); add(scene, new THREE.TubeGeometry(curve, 14, .004, 4), M.plastic);
// revistas, CD, lata, caneca
[[.36, .33, .25, 0], [.39, .35, -.28, 1], [.35, .36, .06, 2]].forEach(([x, z, r, i]) => { const g = new THREE.Group(); g.position.set(x, DT + .008 + i * .014, z); g.rotation.y = r; scene.add(g); add(g, box(.2, .013, .265), M.white); add(g, new THREE.PlaneGeometry(.2, .265), mat({ map: T.mag[(i + 1) % 3], roughness: .35 }), [0, .0075, 0], [-Math.PI / 2, 0, 0]); });
add(scene, new THREE.CircleGeometry(.06, 14), M.cd, [.12, DT + .003, .5], [-Math.PI / 2, 0, .4]);
const can = new THREE.Group(); can.position.set(-.06, DT, .46); can.rotation.y = -.5; scene.add(can); loft(can, [ring(.122, .001, .001), ring(.122, .026, .026), ring(.112, .033, .033), ring(.01, .033, .033), ring(0, .027, .027)], 10, M.can); add(can, box(.016, .003, .022), M.chrome, [0, .124, .004]);
// cadeira
const chair = new THREE.Group(); scene.add(chair);
loft(chair, [ring(.475, .001, .001), ring(.475, .21, .2), ring(.43, .22, .21), ring(.42, .001, .001)], 8, M.seat, .6);
loft(chair, [ring(.98, .15, .02, -.27), ring(.95, .19, .028, -.265), ring(.68, .19, .028, -.235), ring(.65, .15, .02, -.235)], 8, M.redGloss, .5); add(chair, box(.05, .32, .02), M.ink, [0, .56, -.235], [.03, 0, 0]);
add(chair, new THREE.CylinderGeometry(.026, .032, .34, 6), M.chrome, [0, .26, 0]); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; add(chair, box(.045, .035, .27), M.ink, [Math.sin(a) * .14, .085, Math.cos(a) * .14], [0, a, 0]); add(chair, new THREE.IcosahedronGeometry(.032, 0), M.ink, [Math.sin(a) * .265, .034, Math.cos(a) * .265]); }

// ---------- personagem ----------
const body = new THREE.Group(); body.position.set(.04, 0, -.27); body.rotation.y = -.2; scene.add(body); chair.position.copy(body.position); chair.rotation.y = -.28; blob(.04, -.2, 1, 1, .6);
const torso = new Limb(body, 8, 12, M.tee, null, true), waist = new Limb(body, 3, 10, M.skin), hips = new Limb(body, 4, 10, M.denim), neck = new Limb(body, 3, 8, M.skin);
const legs = [-1, 1].map(s => ({ s, l: new Limb(body, 8, 9, M.denim), shoe: new THREE.Group() }));
legs.forEach(L => { body.add(L.shoe); const g = L.shoe;
  const sr = (z, w, y, h) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
  loft(g, [sr(-.095, .001, .06, .001), sr(-.095, .035, .062, .036), sr(-.05, .046, .072, .046), sr(.03, .05, .068, .042), sr(.1, .055, .052, .028), sr(.15, .042, .044, .018), sr(.155, .001, .042, .001)], 8, M.redGloss, .6);
  loft(g, [sr(-.105, .001, .018, .001), sr(-.105, .042, .018, .018), sr(0, .056, .018, .018), sr(.1, .062, .018, .018), sr(.165, .046, .02, .018), sr(.168, .001, .02, .001)], 8, M.white, .4);
  for (let i = 0; i < 4; i++) add(g, box(.056 - i * .002, .007, .011), M.white, [0, .112 - i * .009, .0 + i * .024], [.35, 0, 0]);
  for (const s of [-1, 1]) add(g, box(.004, .014, .085), M.white, [s * .054, .062, .02], [.35, 0, 0]); });
const arms = [-1, 1].map(s => { const a = { s, l: new Limb(body, 7, 7, M.skin), sl: new Limb(body, 4, 8, M.sleeve), hand: new THREE.Group(), f: [] }; body.add(a.hand);
  const sr = (z, w, y, h) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
  loft(a.hand, [sr(-.02, .02, 0, .017), sr(.02, .034, 0, .017), sr(.062, .037, -.003, .013), sr(.066, .001, -.003, .001)], 8, M.skin, .55);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set((i - 1.5) * .0185, -.002, .058); a.hand.add(g); const L = [.044, .052, .05, .038][i]; add(g, box(.0155, .016, L), M.skin, [0, 0, L / 2]); const t = new THREE.Group(); t.position.z = L - .004; g.add(t); t.rotation.x = .55; add(t, box(.014, .014, .03), M.skin, [0, 0, .013]); add(t, box(.012, .004, .014), M.redGloss, [0, .008, .022]); a.f.push(g); }
  const th = add(a.hand, box(.018, .018, .056), M.skin, [-s * .04, -.004, .03], [.2, -s * .55, 0]); return a; });
const rel = add(body, box(.034, .026, .03), M.pad), relF = add(rel, box(.026, .02, .006), M.lens, [0, .014, 0], [Math.PI / 2, 0, 0]); // relógio
// cabeça
const head = new THREE.Group(); body.add(head);
const hr = (y, w, d, z) => ring(y, w, d, z);
loft(head, [hr(.135, .001, .001, -.01), hr(.12, .046, .06, -.012), hr(.08, .073, .092, -.008), hr(.03, .079, .099, -.002), hr(-.012, .077, .095, .002), hr(-.05, .068, .083, .01), hr(-.085, .05, .06, .026), hr(-.108, .03, .034, .042), hr(-.112, .001, .001, .04)], 14, M.face).geometry.attributes.uv.array.forEach((_, i, a) => { if (i % 2) { const ys = [.135, .12, .08, .03, -.012, -.05, -.085, -.108, -.112]; a[i] = 1 - (.135 - ys[Math.floor((i >> 1) / 15)]) / .247; } });
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .028, .092, -.016, -.03, .086, .016, -.03, .086, 0, -.022, .122], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.5, .9, .3, .5, .7, .5, .5, .3], 2)); g.setIndex([0, 1, 3, 0, 3, 2, 1, 2, 3]); g.computeVertexNormals(); add(head, g, M.skin); }
const glasses = new THREE.Group(); head.add(glasses);
for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .036, .02, .098); g.rotation.y = s * .32; g.rotation.z = s * .12; glasses.add(g); add(g, new THREE.SphereGeometry(1, 9, 5), M.lens, null, null, [.031, .0185, .009]); add(g, new THREE.TorusGeometry(.03, .0038, 4, 10), M.chrome, [0, 0, .001], null, [1.04, .66, 1]); add(glasses, box(.004, .006, .1), M.chrome, [s * .075, .026, .04], [0, -s * .12, 0]); }
add(glasses, box(.016, .005, .006), M.chrome, [0, .024, .108]);
for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(.014, .003, 4, 8), M.chrome, [s * .08, -.06, .0], [0, Math.PI / 2, 0]);
// cabelo cacheado: aglomerado de icosaedros
const curls = [];
function curl(x, y, z, r) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.sin(p.getX(i) * 7.1 + x * 90) * Math.cos(p.getY(i) * 6.3 + y * 70) * .13 + 1; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); } g.computeVertexNormals(); curls.push(add(head, g, M.hair, [x, y, z], [x * 40, y * 40, z * 40], [r, r * .92, r])); }
curl(0, .075, -.045, .105);
for (let row = 0; row < 5; row++) { const y = [.13, .085, .03, -.025, -.075][row], R = [.062, .1, .115, .118, .108][row], n = [6, 10, 10, 10, 9][row]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + row * .35, sx = Math.sin(a), cz = Math.cos(a); if (cz > [2, .72, .32, .22, .12][row]) continue; curl(sx * R * .92, y + (rnd() - .5) * .018, cz * R - .02, .036 + rnd() * .011); } }
[[-.062, .108, .058, .031], [-.03, .118, .074, .03], [.006, .122, .078, .031], [.04, .115, .07, .031], [.068, .098, .05, .03], [-.045, .09, .087, .019], [.028, .097, .09, .02]].forEach(c => curl(...c));
// fones
const ph = new THREE.Group(); head.add(ph); ph.position.set(0, .015, -.02); add(ph, new THREE.TorusGeometry(.152, .009, 4, 12, Math.PI), M.chrome, [0, .015, 0], null, [.97, .98, 2.2]);
for (const s of [-1, 1]) { add(ph, new THREE.CylinderGeometry(.046, .046, .03, 9), M.pad, [s * .135, -.0, 0], [0, 0, Math.PI / 2]); add(ph, new THREE.CylinderGeometry(.036, .045, .022, 9), M.redGloss, [s * .16, 0, 0], [0, 0, -s * Math.PI / 2]); }

// ---------- luz ----------
scene.add(new THREE.HemisphereLight('#fff1f0', '#d9809c', 1.0));
const sun = new THREE.DirectionalLight('#fff2e4', 2.5); sun.position.set(2.3, 3.6, 2.2); sun.target.position.set(0, .5, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 9 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .012; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#ffb0cb', 1.2); rim.position.set(-2.4, 2, -2.4); scene.add(rim);
const glow = new THREE.PointLight('#a8ffd0', .3, 1.6, 1.6); glow.position.set(0, .26, -.34); crt.add(glow);

// ---------- tela do computador ----------
const P3 = []; { const n = 3; for (let i = 0; i < n; i++) { const a = i * Math.PI / 3; const c = Math.cos(a), s = Math.sin(a), w = .2, d = .2; const q = []; for (const z of [-d, d]) for (const [u, v] of [[-1, -w], [1, -w], [1, w], [-1, w]]) q.push([u * c - v * s, u * s + v * c, z]); P3.push(q); } }
function drawScreen(t) {
  const g = sg; g.fillStyle = '#0D2A1C'; g.fillRect(0, 0, 160, 120); g.fillStyle = '#C9C2B2'; g.fillRect(0, 0, 160, 9); g.fillStyle = PAL.red; g.fillRect(2, 2, 5, 5); g.fillStyle = '#6b6558'; for (let i = 0; i < 4; i++) g.fillRect(12 + i * 16, 4, 11, 2);
  g.fillStyle = '#134029'; g.fillRect(0, 9, 16, 111); g.fillRect(126, 9, 34, 111); g.fillStyle = '#6fb48c'; for (let i = 0; i < 7; i++) { g.fillStyle = i == Math.floor(t * 1.5) % 7 ? PAL.red : '#6fb48c'; g.fillRect(4, 14 + i * 13, 8, 8); }
  for (let i = 0; i < 6; i++) { g.fillStyle = '#0c2c1c'; g.fillRect(130, 16 + i * 12, 26, 4); g.fillStyle = '#EFD3E1'; g.fillRect(130, 16 + i * 12, 8 + 14 * (.5 + .5 * Math.sin(t * (i % 3 + 1) * Math.PI * 2 / DUR * 2 + i)), 4); }
  g.strokeStyle = '#1E6A42'; g.lineWidth = 1; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(16 + i * 14, 118); g.lineTo(50 + i * 5, 84); g.stroke(); } for (const y of [84, 91, 101, 114]) { g.beginPath(); g.moveTo(17, y); g.lineTo(125, y); g.stroke(); }
  const r = t / DUR * Math.PI * 4, cy = Math.cos(r), sy = Math.sin(r), cx = Math.cos(.35), sx = Math.sin(.35), pr = p => { let x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cx - z * sx; z = p[1] * sx + z * cx; const k = 38 * 4 / (4 + z); return [71 + x * k, 60 + y * k, z]; };
  const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]], fs = []; P3.forEach(q => { const s = q.map(pr); F.forEach((f, i) => fs.push({ i, p: f.map(k => s[k]), z: f.reduce((a, k) => a + s[k][2], 0) })); }); fs.sort((a, b) => b.z - a.z);
  for (const f of fs) { g.fillStyle = ['#F07FA3', '#E0527F', '#B02F5C', '#F6A9C0', '#FFD3DF', '#C93E6C'][f.i]; g.beginPath(); f.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.strokeStyle = '#B9E04E'; g.lineWidth = .6; g.stroke(); }
  scrT.needsUpdate = true;
}

// ---------- animação ----------
function ik(a, b, l1, l2, pole) { const d = b.clone().sub(a); let L = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { e: a.clone().addScaledVector(d, x).addScaledVector(p, h), w: a.clone().addScaledVector(d, L) }; }
const mix = (a, b, t) => a.clone().lerp(b, t);
const SHOTS = [
  { a: 0, b: 4.5, p0: [2.0, 2.4, 4.9], p1: [1.65, 2.3, 5.0], l0: [-.12, .79, .12], l1: [-.12, .79, .12], f: 23 },
  { a: 4.5, b: 7.5, p0: [.95, 1.42, 1.75], p1: [.72, 1.38, 1.7], l0: [.0, 1.16, -.22], l1: [-.02, 1.16, -.22], f: 22 },
  { a: 7.5, b: 10, p0: [-1.0, 1.66, -1.62], p1: [-.92, 1.58, -1.45], l0: [-.34, 1.0, .2], l1: [-.36, 1.0, .2], f: 32 },
  { a: 10, b: 12.01, p0: [2.16, 2.45, 4.86], p1: [2.0, 2.4, 4.9], l0: [-.12, .79, .12], l1: [-.12, .79, .12], f: 23 },
];
const BEAT = Math.PI * 2 * 2; // 120 bpm
export function render(t) {
  t = ((t % DUR) + DUR) % DUR; const nod = Math.pow(.5 + .5 * Math.cos(t * BEAT), 2), br = Math.sin(t / DUR * Math.PI * 2 * 4);
  const lookCam = ease((t - 5.2) / .45) * (1 - ease((t - 7) / .4));
  // tronco
  const lean = .055, hip = V(0, .52, 0), top = V(0, 1.03 + br * .003, lean + .02), at = (k, z = 0) => mix(hip, top, k).add(V(0, 0, z));
  hips.set([at(-.09), at(-.02), at(.1), at(.2)], [[.12, .11], [.165, .14], [.155, .12], [.137, .1]]); waist.set([at(.14), at(.25), at(.4)], [[.13, .095], [.118, .085], [.12, .085]]);
  torso.set([at(1.03), at(1.01), at(.95), at(.82), at(.64, .006), at(.46, .006), at(.3, .006), at(.27, .004)], [[.05, .05], [.105, .066], [.178, .086], [.184, .11], [.178, .118], [.172, .112, .03], [.172, .112, .04], [.155, .098, .04]]);
  const hb = top.clone().add(V(0, .175 - nod * .007, .035)); neck.set([top.clone().add(V(0, -.03, 0)), mix(top, hb, .35), mix(top, hb, .8)], [.058, .045, .045]);
  head.position.copy(hb); head.rotation.set(lerp(.2 + nod * .07, .1, lookCam), lerp(-.3 + Math.sin(t * Math.PI * 2 / 3) * .05, .66, lookCam), nod * .035 - lookCam * .08); head.scale.setScalar(1.14);
  glasses.position.set(0, -.008 * lookCam, 0); glasses.rotation.x = .02 + lookCam * .05;
  // pernas
  legs.forEach(L => { const s = L.s, tap = s > 0 ? nod * .16 : 0, hp = V(s * .085, .53, .02), kn = V(s * .155, .535 + tap * .06, .42), an = V(s * .15, .11, .45 + (s < 0 ? .07 : -.06)); if (s < 0) { kn.z = .43; }
    L.l.set([hp, mix(hp, kn, .4), mix(hp, kn, .85), kn.clone().add(V(0, -.035, .035)), mix(kn, an, .3), mix(kn, an, .6), mix(kn, an, .9), mix(kn, an, 1.08)], [[.098, .1], [.1, .1], [.092, .09], [.09, .088], [.092, .094, .02], [.102, .106, .03], [.115, .122, .04], [.118, .126, .05]]);
    L.shoe.position.set(an.x + s * .006, 0, an.z + .035); L.shoe.rotation.set(-tap, s * .16, 0); L.shoe.scale.setScalar(1.12); });
  // braços: esquerda digita, direita no mouse
  body.updateMatrixWorld(); const inv = body.matrixWorld.clone().invert(); const mv = V(Math.sin(t * Math.PI * 2 / 3) * .022, 0, Math.sin(t * Math.PI * 2 / 1.5) * .014);
  mouse.position.set(.14 + mv.x, DT + .006, .125 + mv.z); mouse.rotation.y = -.15;
  const typ = Math.sin(t * Math.PI * 2 * 1.5);
  const tg = [V(-.2 + Math.sin(t * Math.PI * 2 / 2) * .035, DT + .066 + Math.abs(typ) * .004, .045), V(mouse.position.x + .004, DT + .057, mouse.position.z - .05)];
  arms.forEach((A, i) => { const s = A.s, sh = V(s * .165, top.y - .045, top.z - .01), wr = tg[i].clone().applyMatrix4(inv), r = ik(sh, wr, .245, .235, V(s * .75, -.7, -.35)), e = r.e, w = r.w;
    A.l.side = V(1, 0, 0); A.l.set([mix(sh, e, .3), mix(sh, e, .5), mix(sh, e, .92), e.clone().lerp(w, .06), mix(e, w, .3), mix(e, w, .75), w], [.03, .042, .037, .036, .038, .028, .024]);
    A.sl.set([V(sh.x * .72, sh.y - .004, sh.z), mix(sh, e, .1), mix(sh, e, .45), mix(sh, e, .72)], [[.012, .02], [.062, .072], [.072, .074, .03], [.078, .078, .05]]);
    A.hand.position.copy(w); const dw = V(i ? -.02 : .05, i ? -.012 : -.018, .09); A.hand.lookAt(body.localToWorld(w.clone()).add(dw)); A.hand.scale.setScalar(1.1);
    A.f.forEach((f, k) => { f.rotation.x = i ? .16 + (k == 1 && Math.sin(t * Math.PI * 2 * 1) > .92 ? .18 : 0) : .22 + Math.max(0, Math.sin(t * Math.PI * 2 * 3 + k * 1.9)) * .38 - .1; });
    if (i == 0) { rel.position.copy(mix(e, w, .86)).add(V(0, .024, 0)); rel.rotation.set(.1, 0, 0); } });
  // brilho do CRT e câmera
  glow.intensity = .3 + .05 * Math.sin(t * 37) + .03 * Math.sin(t * 91); drawScreen(t);
  const S = SHOTS.find(s => t >= s.a && t < s.b), k = (t - S.a) / (S.b - S.a), L3 = (a, b) => a.map((v, i) => lerp(v, b[i], k)); cam.position.set(...L3(S.p0, S.p1)); cam.fov = S.f; cam.updateProjectionMatrix(); cam.lookAt(...L3(S.l0, S.l1));
  renderer.render(scene, cam);
}
export function setBg(c) { scene.background.set(c); }
window.__render = t => { render(t); return canvas.toDataURL('image/png'); }; window.__setBg = setBg; window.__cam = cam;
if (!location.hash.includes('export')) { const t0 = performance.now(); let last = -1; (function loop() { const f = Math.floor((performance.now() - t0) / 1000 * 15); if (f !== last) { last = f; render(f / 15); } requestAnimationFrame(loop); })(); }
window.__ready = true;
