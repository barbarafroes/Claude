import * as THREE from 'three';
import { Delaunay } from 'd3-delaunay';
import SIT from 'situacao';
import { eventos } from './eventos.js';
import * as CORPO from './corpo.js';
import * as REAL from './real.js';
import { STYLES } from './estilos.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------- base ----------
const EST = window.__ESTILO || 'realista', ID = { pintado: 6, realista: 9 }[EST], PS = SIT.personagem || {}, ST = { ...STYLES[ID], ...(SIT.cores || {})[EST] };
if (SIT.cenario) ST.scene = 'proprio'; if (PS.goggles !== undefined) ST.goggles = PS.goggles; if (SIT.camera) ST.cam = { ...ST.cam, ...SIT.camera };
if (ST.op) ST.op = { ...ST.op, ...PS, roupa: { ...ST.op.roupa, ...PS.roupa }, oculos: { ...ST.op.oculos, ...PS.oculos } };
const RL0 = !!ST.real, LZ = SIT.luz || {}, LS = LZ.sol || {}, LC = LZ.ceu || {}; if (LS.dir) REAL.SUN.set(...LS.dir).normalize(); ST.sun = [LS.cor || ST.sun[0], ST.sun[1] * (LS.forca ?? 1), LS.dir ? new THREE.Vector3(...LS.dir).normalize().multiplyScalar(4.3).toArray() : ST.sun[2]]; ST.hemi = [LC.cor || ST.hemi[0], LC.chao || ST.hemi[1], ST.hemi[2] * (LC.forca ?? 1)]; ST.env *= LC.forca ?? 1; ST.rim = [LC.cor || ST.rim[0], ST.rim[1] * (LC.forca ?? 1)];
if (RL0) REAL.ligarLuzRealista();
const EV = eventos(SIT), OLHAR = SIT.olhar || [[5.2, 7]];
const CE = !!ST.centro, RL = !!ST.real, TS = RL ? 6 : 1, KS = RL ? 5 : 1, OP = ST.op || null;
export const W = ST.w, H = ST.h, DUR = SIT.duracao || 12;
const PAL = { rosa: RL ? '#FF6A9E' : '#FF4FA8', paper: '#F1EBED', ink: '#1C1A1B', beige: ST.beige, skin: ST.skin };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const out = document.getElementById('c'); out.width = W; out.height = H; const octx = out.getContext('2d', { willReadFrequently: !!ST.facet });
const canvas = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); 
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = ST.env;
const cam = new THREE.PerspectiveCamera(20, W / H, 0.1, RL ? 200 : 40);

// ---------- texturas procedurais ----------
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w * TS; c.height = h * TS; const g = c.getContext('2d', { willReadFrequently: RL }); g.scale(TS, TS); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; if (RL) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; }
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t;
}
function noise(g, w, h, amt) {
  if (RL) { w = g.canvas.width; h = g.canvas.height; amt *= .3; }
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * amt; for (let k = 0; k < 3; k++) d.data[i + k] += n; }
  g.putImageData(d, 0, 0);
}
function blotch(g, w, h, n, col, r) { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, q = r * (.4 + rnd()); const a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, col); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); } }
function asterisk(g, x, y, r, w, col) { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } }
function folds(g, w, h, n, dark, light) {
  if (RL) return;
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, l = h * (.12 + rnd() * .25), k = (rnd() - .5) * w * .15;
    for (const [o, c] of [[0, dark], [1.5, light]]) { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + k + o, y + l / 2, x + k * .3 + o, y + l); g.stroke(); } }
}
const T = {
  tee: tex(256, 128, (g, w, h) => {
    g.fillStyle = ST.tee; g.fillRect(0, 0, w, h); folds(g, w, h, 34, 'rgba(50,25,45,.2)', `rgba(255,255,255,${ID > 3 ? .1 : .5})`);
    const s = g.createLinearGradient(0, h * .6, 0, h); s.addColorStop(0, 'rgba(90,60,70,0)'); s.addColorStop(1, 'rgba(90,60,70,.35)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    if (ST.jacket) { g.fillStyle = ST.camisa || '#1B1D20'; g.fillRect(116, 0, 24, h); g.fillStyle = '#8b8d90'; g.fillRect(115, 0, 2, h); g.fillRect(139, 0, 2, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(90, 58, 18, 2); g.fillRect(148, 58, 18, 2); g.fillStyle = ST.trim; g.fillRect(0, h - 12, w, 12); }
    g.fillStyle = 'rgba(80,60,70,.35)'; g.fillRect(0, h - 5, w, 1); noise(g, w, h, 16);
  }),
  sleeve: tex(64, 32, (g, w, h) => { g.fillStyle = ST.tee; g.fillRect(0, 0, w, h); folds(g, w, h, 9, 'rgba(50,25,45,.24)', `rgba(255,255,255,${ID > 3 ? .1 : .45})`); g.fillStyle = ST.trim; g.fillRect(0, h - 4, w, ST.jacket ? 4 : 2); noise(g, w, h, 16); }),
  denim: tex(96, 128, (g, w, h) => {
    g.fillStyle = ST.denim; g.fillRect(0, 0, w, h); blotch(g, w, h, 9, 'rgba(150,160,185,.32)', 30); folds(g, w, h, 20, 'rgba(10,10,18,.5)', 'rgba(170,180,205,.25)');
    g.fillStyle = 'rgba(205,150,90,.75)'; for (let y = 0; y < h; y += 3) { g.fillRect(24, y, 1, 2); g.fillRect(72, y, 1, 2); } noise(g, w, h, 26);
  }),
  skin: tex(32, 64, (g, w, h) => { g.fillStyle = PAL.skin; g.fillRect(0, 0, w, h); blotch(g, w, h, 6, 'rgba(120,55,40,.22)', 14); noise(g, w, h, 12); }),
  hair: tex(128, 64, (g, w, h) => { g.fillStyle = ST.hair[0]; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.globalAlpha = .35 + rnd() * .5; g.fillStyle = ST.hair[i % 4]; g.fillRect(Math.floor(rnd() * w), 0, 1 + (i % 2), h); } g.globalAlpha = 1; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(.25, 'rgba(255,225,205,0)'); q.addColorStop(.42, 'rgba(255,225,205,.22)'); q.addColorStop(.58, 'rgba(255,225,205,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); noise(g, w, h, 12); }),
  face: tex(256, 128, (g, w, h) => {
    g.fillStyle = PAL.skin; g.fillRect(0, 0, w, h); const X = 128;
    for (const s of [-1, 1]) { const q = g.createRadialGradient(X + s * 27, 84, 0, X + s * 27, 84, 17); q.addColorStop(0, OP ? 'rgba(235,100,110,.24)' : 'rgba(235,90,110,.42)'); q.addColorStop(1, 'rgba(222,72,92,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    let q = g.createLinearGradient(0, 108, 0, h); q.addColorStop(0, 'rgba(80,35,25,0)'); q.addColorStop(1, OP ? 'rgba(80,35,25,.12)' : 'rgba(80,35,25,.55)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (RL) { blotch(g, w, h, 90, 'rgba(190,90,75,.07)', 7); blotch(g, w, h, 60, 'rgba(255,225,205,.09)', 6); q = g.createRadialGradient(X, 86, 0, X, 86, 9); q.addColorStop(0, 'rgba(220,95,90,.28)'); q.addColorStop(1, 'rgba(220,95,90,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(130,70,45,${.12 + rnd() * .22})`; g.beginPath(); g.arc(X + (rnd() - .5) * 74, 76 + (rnd() - .5) * 20, .25 + rnd() * .4, 0, 7); g.fill(); }
      for (const s of [-1, 1]) { q = g.createRadialGradient(X + s * 23, 57, 3, X + s * 23, 57, 15); q.addColorStop(0, OP ? 'rgba(130,60,55,.32)' : 'rgba(120,50,50,.5)'); q.addColorStop(1, 'rgba(120,50,50,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.lineWidth = .26; for (let i = 0; i < 620; i++) { const u = rnd(), v = (rnd() + rnd()) / 2 - .5, y = (OP ? 40.5 - Math.sin(u * 2.5 + .1) * 3.6 + u * 2.2 : 41.5 - Math.sin(u * 2.2 + .25) * 3.1 + u * 1.8) + v * ((OP ? 3.5 : 4.6) - (OP ? 2.3 : 3) * u), x = X + s * (11.5 + u * 24); g.strokeStyle = `rgba(38,24,22,${.2 + rnd() * .35})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .8, y - .9 + u, x + s * (2 + u * 1.2), y - .9 + u * 1.9); g.stroke(); } }
      const BC = OP ? OP.boca : ['#A5434F', '#8E3340', '#B9525C', '#A84A54']; if (OP) { g.save(); g.translate(X, 101.5); g.scale(.8, .92); g.translate(-X, -101.5); } q = g.createLinearGradient(0, 94, 0, 109); [0, .45, .55, 1].forEach((o, i) => q.addColorStop(o, BC[i])); g.filter = 'blur(3px)'; g.fillStyle = q; g.beginPath(); const CB = 101.2 - (OP && OP.sorriso || 0) * 2.2; g.moveTo(X - 16, CB); g.quadraticCurveTo(X - 7, 95.5, X - 3.5, 95.6); g.quadraticCurveTo(X, 97.4, X + 3.5, 95.6); g.quadraticCurveTo(X + 7, 95.5, X + 16, CB); g.quadraticCurveTo(X + 7, 108.4, X, 108.4); g.quadraticCurveTo(X - 7, 108.4, X - 16, CB); g.fill(); g.strokeStyle = 'rgba(70,16,26,.85)'; g.lineWidth = .7; g.beginPath(); g.moveTo(X - 15.5 - (CB < 101 ? 1.4 : 0), CB - (CB < 101 ? .5 : 0)); g.quadraticCurveTo(X - 5, 101.9, X, 101.2); g.quadraticCurveTo(X + 5, 101.9, X + 15.5 + (CB < 101 ? 1.4 : 0), CB - (CB < 101 ? .5 : 0)); g.stroke(); g.filter = 'none'; if (OP) g.restore(); g.fillStyle = 'rgba(70,30,22,.85)'; g.beginPath(); g.arc(X + 26, 94, .8, 0, 7); g.fill(); noise(g, w, h, 11); return; }
    g.fillStyle = 'rgba(255,205,170,.35)'; g.fillRect(X - 2, 52, 4, 24); g.fillStyle = 'rgba(80,30,25,.4)'; g.fillRect(X - 9, 88, 18, 2);
    for (const s of [-1, 1]) { g.fillStyle = '#2A1512'; for (let i = 0; i < 24; i++) { const y = 41.5 - Math.sin(i / 23 * 2.4) * 3.6 + i * .1, k = i < 16 ? 4 : 3; g.fillRect(X + s * (11 + i) - .5, Math.round(y), 1.5, k); }
      g.fillStyle = '#F3E6DF'; g.fillRect(X + s * 23 - 8, 55, 16, 6); g.fillStyle = '#23110E'; g.fillRect(X + s * 23 - 3, 54, 7, 7); g.fillRect(X + s * 23 - 10, 52, 20, 3); }
    g.fillStyle = ST.lips[0]; g.beginPath(); g.moveTo(X - 17, 101); g.lineTo(X - 5, 96); g.lineTo(X, 98); g.lineTo(X + 5, 96); g.lineTo(X + 17, 100); g.lineTo(X + 17, 102); g.fill();
    g.fillStyle = ST.lips[1]; g.beginPath(); g.moveTo(X - 16, 101); g.lineTo(X + 17, 101); g.lineTo(X + 7, 108); g.lineTo(X - 7, 108); g.fill();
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
  desk: tex(128, 64, (g, w, h) => { g.fillStyle = ST.desk; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '30,10,30'},${rnd() * .22})`; g.fillRect(0, y, w, 1); } noise(g, w, h, 14); }),
  keys: tex(96, 32, (g, w, h) => { g.fillStyle = '#A79F8B'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 15; x++) { if (y == 4 && x > 4 && x < 10) continue; g.fillStyle = (x * 7 + y * 3) % 11 == 0 ? '#8F8875' : '#E9E3D2'; g.fillRect(3 + x * 6, 2 + y * 6, 5, 5); } g.fillStyle = '#E9E3D2'; g.fillRect(33, 26, 29, 5); g.fillStyle = PAL.rosa; g.fillRect(3, 2, 5, 5); }),
  can: tex(64, 48, (g, w, h) => { g.fillStyle = ST.can; g.fillRect(0, 0, w, h); g.fillStyle = '#F1EBED'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(20, 14, 40, 44, 64, 24); g.lineTo(64, 31); g.bezierCurveTo(40, 50, 20, 22, 0, 37); g.fill(); asterisk(g, 32, 12, 7, 3, '#F1EBED'); asterisk(g, 0, 12, 7, 3, '#F1EBED'); g.fillStyle = '#c9c9cc'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); }),
  mag: [0, 1, 2].map(k => tex(64, 84, (g, w, h) => {
    const [a, b, c] = ST.mags[k]; g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.fillStyle = b; if (k == 0) { g.beginPath(); g.arc(32, 50, 23, 0, 7); g.fill(); asterisk(g, 32, 50, 15, 7, a); } else if (k == 1) { for (let i = 0; i < 6; i++) g.fillRect(6 + i * 9, 34 + i * 6, 8, 44 - i * 6); } else for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) g.fillRect(6 + x * 10, 28 + y * 10, 10, 10);
    g.fillStyle = c; for (let i = 0; i < 5; i++) g.fillRect(6 + i * 11, 6, 8, 13); g.fillRect(6, 22, 36, 2); noise(g, w, h, 14);
  })),
  cd: tex(64, 64, (g, w, h) => { const q = g.createConicGradient(0, 32, 32); ['#dfe3ea', '#f3c9dc', '#cfe8dc', '#f6f6f8', '#c9d2ee', '#dfe3ea'].forEach((c, i) => q.addColorStop(i / 5, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#6c6c74'; g.beginPath(); g.arc(32, 32, 8, 0, 7); g.fill(); g.fillStyle = PAL.ink; g.beginPath(); g.arc(32, 32, 4, 0, 7); g.fill(); asterisk(g, 32, 14, 6, 2, PAL.rosa); }),
};
// roughness map da mesa: manchas polidas x foscas
const deskRough = tex(64, 32, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); blotch(g, w, h, 12, 'rgba(30,30,30,.6)', 12); noise(g, w, h, 40); }); deskRough.colorSpace = THREE.NoColorSpace;

const rel_ = (w, h, draw, rep) => { const t = tex(w, h, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); draw(g, w, h); }, rep); t.colorSpace = THREE.NoColorSpace; return t; };
const vincos = (g, w, h, n, L, vert) => { g.filter = 'blur(7px)'; for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, l = L * (.5 + rnd()), a = vert ? 1.57 + (rnd() - .5) * .7 : (rnd() - .5) * .9, k = (rnd() - .5) * l * .5, up = i % 2; g.strokeStyle = up ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.5)'; g.lineWidth = 1.6 + rnd() * 2.4; for (const o of [-w, 0, w]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + Math.cos(a) * l / 2 - Math.sin(a) * k, y + Math.sin(a) * l / 2 + Math.cos(a) * k, x + o + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } g.filter = 'none'; };
const BP = RL ? { tee: rel_(256, 128, (g, w, h) => { vincos(g, w, h, 46, 40, true); noise(g, w, h, 60); for (const x of [116, 140]) { g.fillStyle = '#ddd'; g.fillRect(x - 1, 0, 2, h); g.fillStyle = '#222'; for (let y = 0; y < h; y += 1.4) g.fillRect(x - 1, y, 2, .6); } for (let x = 0; x < w; x += 1.6) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, h - 12, .7, 12); } }),
  sleeve: rel_(64, 64, (g, w, h) => { vincos(g, w, h, 34, 20, false); noise(g, w, h, 60); for (let x = 0; x < w; x += 1.3) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, h - 8, .6, 8); } }),
  denim: rel_(96, 128, (g, w, h) => { vincos(g, w, h, 34, 26, false); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = .22; for (let i = -h; i < w; i += .6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } noise(g, w, h, 90); }),
  hair: rel_(128, 32, (g, w, h) => { for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${.15 + rnd() * .4})`; g.fillRect(rnd() * w, 0, .12 + rnd() * .5, h); } }),
  pele: rel_(64, 64, (g, w, h) => { noise(g, w, h, 170); }, [6, 6]), grao: rel_(64, 64, (g, w, h) => { noise(g, w, h, 260); }, [3, 3]), madeira: rel_(64, 128, (g, w, h) => { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .5})`; g.fillRect(rnd() * w, rnd() * h - 20, .2 + rnd() * .7, 10 + rnd() * 60); } noise(g, w, h, 90); }) } : {};
const fios = RL ? rel_(128, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < (OP ? 2600 : 700); i++) { g.fillStyle = '#000'; g.fillRect(rnd() * w, h - .6 - rnd() ** (OP ? 1.6 : 2) * (OP ? 6.5 : 5), OP ? .08 + rnd() * .12 : .2 + rnd() * .35, 8); } }) : null;
// ---------- materiais (com "vertex snapping" de PS1) ----------
function mat(o = {}, phys) {
  if (RL) { const { flatShading, ...q } = o; return new THREE.MeshPhysicalMaterial({ roughness: .85, metalness: 0, side: THREE.DoubleSide, ...q }); }
  const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: .85, metalness: 0, side: THREE.DoubleSide, ...o });
  if (ST.snap) m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec2 gr = vec2(${W}.,${H}.)*.5; gl_Position.xy = floor(gl_Position.xy/gl_Position.w*gr+.5)/gr*gl_Position.w;`); };
  return m;
}
const M = {
  tee: mat({ map: T.tee }), sleeve: mat({ map: T.sleeve }), denim: mat({ map: T.denim }), skin: mat({ map: T.skin, roughness: .62 }), face: mat({ map: T.face, roughness: .6 }),
  hair: mat({ map: T.hair, roughness: .55, flatShading: true }), plastic: mat({ map: T.plastic, roughness: .6, flatShading: true }), crtBack: mat({ map: T.crtBack }), vents: mat({ map: T.vents }), tower: mat({ map: T.tower }),
  desk: mat({ map: T.desk, roughness: 1, roughnessMap: deskRough, flatShading: true }), keys: mat({ map: T.keys }), ink: mat({ color: ST.legs, roughness: .7, flatShading: true }),
  chrome: mat({ color: '#D5D8DE', metalness: .9, roughness: .25, flatShading: true }), pad: mat({ color: '#2a2628', roughness: .9, flatShading: true }),
  chair: mat({ color: ST.chair, roughness: .45, clearcoat: .6, clearcoatRoughness: .2, flatShading: true }, true), shoe: mat({ color: ST.shoe, roughness: .4, clearcoat: 1, clearcoatRoughness: .12, flatShading: true }, true), nails: mat({ color: ST.nails, roughness: .3 }), mpad: mat({ color: ST.pad }), pink: mat({ color: PAL.rosa, roughness: .4, clearcoat: 1, clearcoatRoughness: .1, flatShading: true }, true), can: mat({ map: T.can, roughness: .35, metalness: .2, clearcoat: 1, clearcoatRoughness: .08 }, true),
  lens: mat({ color: ST.lens, roughness: .12, clearcoat: 1, clearcoatRoughness: .03, emissive: ST.lens, emissiveIntensity: .18 }, true),
  white: mat({ color: '#DDD5D2', roughness: .5, flatShading: true }), mug: mat({ color: PAL.rosa, roughness: .3, clearcoat: 1, flatShading: true }, true), cd: mat({ map: T.cd, metalness: .35, roughness: .2 }), seat: mat({ color: '#2B272A', flatShading: true }),
};

if (RL) { const S = (m, o) => { Object.assign(m, o); };
  for (const k of ['tee', 'sleeve']) S(M[k], { bumpMap: BP[k], bumpScale: 5, roughness: .52, sheen: .5, sheenRoughness: .4, sheenColor: new THREE.Color('#ff8f8f') }); S(M.denim, { bumpMap: BP.denim, bumpScale: 4, roughness: .9, sheen: .25, sheenRoughness: .8 });
  for (const k of ['skin', 'face']) S(M[k], { bumpMap: BP.pele, bumpScale: .35, roughness: .58, sheen: .3, sheenRoughness: .6, sheenColor: new THREE.Color('#ff8a70'), specularIntensity: .55, emissive: new THREE.Color('#7a2a1c'), emissiveIntensity: .06 });
  S(M.hair, { bumpMap: BP.hair, bumpScale: 2.5, roughness: .34, anisotropy: .35, anisotropyRotation: Math.PI / 2, color: new THREE.Color(1.5, 1.4, 1.4) }); if (OP) M.hair.specularIntensity = .45; M.casca = M.hair.clone(); M.casca.alphaMap = fios; M.casca.alphaTest = .5;
  for (const k of ['plastic', 'crtBack', 'vents', 'tower']) S(M[k], { bumpMap: BP.grao, bumpScale: .6, roughness: .5 }); S(M.desk, { roughness: .7, clearcoat: .35, clearcoatRoughness: .25, bumpMap: BP.madeira, bumpScale: .5 }); S(M.ink, { roughness: .4 }); S(M.chrome, { metalness: 1, roughness: .16 }); S(M.pad, { roughness: .55, bumpMap: BP.grao, bumpScale: .5 }); S(M.chair, { roughness: .75, sheen: .4, bumpMap: BP.grao, bumpScale: 2, clearcoat: 0 }); S(M.shoe, { roughness: .5, clearcoat: .25, bumpMap: BP.grao, bumpScale: .8 }); S(M.lens, { emissiveIntensity: 0, transparent: true, opacity: .3, roughness: .03, envMapIntensity: 1.6 }); S(M.keys, { map: null, color: new THREE.Color('#3b382f') }); S(M.white, { roughness: .6 }); }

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
    const a = (j % seg) / seg * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), f = v => Math.abs(v) < 1e-6 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), sq), s = -f(S), c = -f(C), w = r.w ? 1 + r.w * (RL ? (r.w > .095 ? .7 * Math.sin(a * 11) : .8 * Math.sin(a * 3 + r.i * 1.7) * Math.sin(r.i * 2.3 + a)) : Math.sin((j % seg) * 2.4 + ri * 1.7)) : 1;
    p.setXYZ(k++, r.c.x + (r.x.x * s + r.z.x * c) * w, r.c.y + (r.x.y * s + r.z.y * c) * w, r.c.z + (r.x.z * s + r.z.z * c) * w);
  }
  p.needsUpdate = true; g.computeVertexNormals(); const n = g.attributes.normal, A = V(), B = V();
  for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg; A.fromBufferAttribute(n, a); B.fromBufferAttribute(n, b); A.add(B).normalize(); n.setXYZ(a, A.x, A.y, A.z); n.setXYZ(b, A.x, A.y, A.z); }
  g.computeBoundingSphere(); return g;
}
const add = (parent, geo, m, p, r, s) => { if (RL) geo = REAL.fina(geo); const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
const ring = (y, w, d, z = 0, x = 0, k = 0) => ({ c: V(x, y, z), x: V(w, 0, 0), z: V(0, 0, d), w: k });
const loft = (parent, rings, seg, m, sq) => { if (RL) { rings = REAL.refina(rings, KS * 2); seg = 72; if (sq < .01) sq = .16; } return add(parent, setLoft(loftGeo(rings.length, seg), rings, seg, sq), m); };
// tubo que segue juntas (refeito a cada quadro)
class Limb {
  constructor(parent, n, seg, m, side, flip) { if (RL) { n = (n - 1) * KS + 1; seg = seg < 0 ? -seg : 40; } this.flip = flip; this.n = n; this.seg = seg; this.geo = loftGeo(n, seg); this.side = side || V(1, 0, 0); add(parent, this.geo, m); }
  set(pts, rad) { const R = []; for (let i = 0; i < pts.length; i++) { const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(); const x = this.side.clone().addScaledVector(d, -this.side.dot(d)).normalize(), z = V().crossVectors(x, d).normalize(); if (this.flip) z.negate(); const r = rad[i], a = r.length ? r[0] : r, b = r.length ? r[1] : r; R.push({ c: pts[i], x: x.multiplyScalar(a), z: z.multiplyScalar(b), w: r[2] || 0 }); } setLoft(this.geo, RL ? REAL.refina(R, KS) : R, this.seg); }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- cenário ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: ST.shadow[0], opacity: ST.shadow[1] })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
function blob(x, z, w, d, o) { if (RL) return; const t = tex(32, 32, (g) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, ST.shadow[0]); q.addColorStop(1, ST.shadow[0] + '00'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o * .8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .003, z); scene.add(m); return m; }
const DT = .74, desk = new THREE.Group(); scene.add(desk);
add(desk, box(1.46, .05, .74), M.desk, [-.08, DT - .025, .33]); if (CE) desk.position.x = .14;
for (const [x, z] of [[-.75, .02], [.59, .02], [-.75, .64], [.59, .64]]) { add(desk, box(.075, DT - .05, .075), M.ink, [x, (DT - .05) / 2, z]); blob(x + desk.position.x, z, .24, .24, .6); }
// monitor CRT
const crt = new THREE.Group(); crt.position.set(...(CE ? [.04, DT, .485] : [-.45, DT, .37])); crt.rotation.y = CE ? 0 : .2; scene.add(crt);
const zr = (z, w, h, y) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
loft(crt, [zr(-.17, .001, .001, .25), zr(-.17, .205, .17, .25), zr(-.08, .21, .175, .25), zr(-.07, .195, .16, .25), zr(.06, .185, .15, .25), zr(.19, .125, .105, .235), zr(.21, .12, .10, .235), zr(.21, .001, .001, .235)], 8, M.plastic, .001);
add(crt, new THREE.PlaneGeometry(.225, .185), M.crtBack, [0, .235, .213]);
for (const s of [-1, 1]) add(crt, new THREE.PlaneGeometry(.11, .15), M.vents, [s * .1915, .25, -.005], [0, s * (Math.PI / 2 - .077), 0]);
loft(crt, [ring(.09, .07, .07), ring(.03, .08, .08), ring(.028, .14, .13), ring(0, .15, .14)], 8, M.plastic);
const scr = document.createElement('canvas'); scr.width = 256 * (RL ? 4 : 1); scr.height = 200 * (RL ? 4 : 1); const sg = scr.getContext('2d'); if (RL) sg.scale(4, 4); const scrT = new THREE.CanvasTexture(scr); scrT.colorSpace = THREE.SRGBColorSpace; scrT.magFilter = scrT.minFilter = THREE.NearestFilter; scrT.generateMipmaps = false;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(.335, .262), new THREE.MeshBasicMaterial({ map: scrT })); screen.position.set(0, .258, -.174); screen.rotation.y = Math.PI; crt.add(screen); if (RL) { scrT.magFilter = scrT.minFilter = THREE.LinearFilter; screen.material.color.setScalar(1.5); add(crt, new THREE.PlaneGeometry(.335, .262), mat({ color: '#000', transparent: true, opacity: .06, roughness: .06, clearcoat: 1 }), [0, .258, -.1755], [0, Math.PI, 0]).castShadow = false; }
add(crt, box(.36, .012, .012), M.ink, [0, .12, -.174]); add(crt, box(.36, .012, .012), M.ink, [0, .395, -.174]); for (const s of [-1, 1]) add(crt, box(.012, .287, .012), M.ink, [s * .174, .258, -.174]);
const adesivo = add(crt, new THREE.PlaneGeometry(.075, .075), mat({ map: tex(32, 32, g => { g.fillStyle = PAL.rosa; g.fillRect(0, 0, 32, 32); asterisk(g, 16, 16, 11, 5, PAL.paper); }) }), [.1735, .27, .1], [0, 0, 0]); adesivo.rotation.set(0, 1.03, .15);
const cac = new THREE.Group(); cac.position.set(.05, .41, -.02); crt.add(cac); { const G = mat({ color: '#1D9A55', flatShading: true, roughness: .8 }), P = mat({ color: PAL.rosa, flatShading: true });
  loft(cac, [ring(.07, .045, .045), ring(.055, .047, .047), ring(.05, .04, .04), ring(0, .03, .03)], 8, P); loft(cac, [ring(.195, .001, .001), ring(.185, .02, .02), ring(.13, .032, .032, 0, 0, .12), ring(.065, .028, .028, 0, 0, .12)], 8, G);
  for (const s of [-1, 1]) { add(cac, box(.035, .018, .018), G, [s * .04, .115 + s * .015, 0]); loft(cac, [ring(.17 + s * .02, .001, .001, 0, s * .055), ring(.16 + s * .02, .012, .012, 0, s * .055), ring(.108 + s * .015, .013, .013, 0, s * .055)], 6, G); }
  for (let i = 0; i < 5; i++) add(cac, box(.012, .008, .024), P, [Math.sin(i * 1.257) * .013, .197, Math.cos(i * 1.257) * .013], [0, i * 1.257, 0]); }
// gabinete no chão
const tow = new THREE.Group(); tow.position.set(CE ? -.36 : -.5, 0, .36); tow.rotation.y = .12; scene.add(tow); add(tow, box(.2, .43, .4), M.plastic, [0, .225, 0]); add(tow, new THREE.PlaneGeometry(.19, .41), M.tower, [0, .225, .203]); add(tow, new THREE.PlaneGeometry(.24, .26), M.vents, [.102, .23, .02], [0, Math.PI / 2, 0]); blob(CE ? -.36 : -.5, .3, .5, .7, .75);
// teclado, mouse
const kb = new THREE.Group(); kb.position.set(...(CE ? [.1, DT, .115] : [-.25, DT, .1])); kb.rotation.y = CE ? 0 : .2; scene.add(kb); add(kb, box(.37, .022, .14), M.plastic, [0, .013, 0]); add(kb, new THREE.PlaneGeometry(.35, .125), M.keys, [0, .026, 0], [-Math.PI / 2, 0, Math.PI]);
if (RL) REAL.teclas(kb, mat, PAL.rosa);
const mouse = new THREE.Group(); scene.add(mouse); loft(mouse, [ring(.034, .001, .001, .0), ring(.033, .018, .03), ring(.018, .031, .05), ring(0, .033, .053)], 8, M.plastic); const mpad = add(scene, box(.23, .006, .2), M.mpad, [CE ? -.21 : .13, DT + .003, .12]);
const curve = new THREE.CatmullRomCurve3(CE ? [V(-.22, DT + .012, .19), V(-.24, DT + .008, .3), V(-.18, DT + .008, .42), V(-.06, DT + .01, .5)] : [V(.14, DT + .012, .18), V(.12, DT + .008, .3), V(-.05, DT + .008, .28), V(-.22, DT + .01, .36)]); const cabo = add(scene, new THREE.TubeGeometry(curve, 14, .004, 4), M.plastic), revistas = new THREE.Group(); scene.add(revistas);
// revistas, CD, lata, caneca
[[.36, .33, .25, 0], [.39, .35, -.28, 1], [.35, .36, .06, 2]].forEach(([x, z, r, i]) => { const g = new THREE.Group(); g.position.set(x + (CE ? .27 : 0), DT + .008 + i * .014, z - (CE ? .2 : 0)); g.rotation.y = r; revistas.add(g); add(g, box(.2, .013, .265), M.white); add(g, new THREE.PlaneGeometry(.2, .265), mat({ map: T.mag[(i + 1) % 3], roughness: .35 }), [0, .0075, 0], [-Math.PI / 2, 0, 0]); });
if (!ST.food) add(scene, new THREE.CircleGeometry(.06, 14), M.cd, [.12, DT + .003, .5], [-Math.PI / 2, 0, .4]);
const can = new THREE.Group(); can.position.set(...(CE ? [.42, DT, .6] : ST.food ? [-.2, DT, .56] : [-.06, DT, .46])); can.rotation.y = -.5; scene.add(can); loft(can, [ring(.122, .001, .001), ring(.122, .026, .026), ring(.112, .033, .033), ring(.01, .033, .033), ring(0, .027, .027)], 10, M.can); add(can, box(.016, .003, .022), M.chrome, [0, .124, .004]);
// cadeira
const chair = new THREE.Group(); scene.add(chair);
loft(chair, [ring(.475, .001, .001), ring(.475, .21, .2), ring(.43, .22, .21), ring(.42, .001, .001)], 8, M.seat, .6);
loft(chair, [ring(.98, .15, .02, -.27), ring(.95, .19, .028, -.265), ring(.68, .19, .028, -.235), ring(.65, .15, .02, -.235)], 8, M.chair, .5); add(chair, box(.05, .32, .02), M.ink, [0, .56, -.235], [.03, 0, 0]);
add(chair, new THREE.CylinderGeometry(.026, .032, .34, 6), M.chrome, [0, .26, 0]); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; add(chair, box(.045, .035, .27), M.ink, [Math.sin(a) * .14, .085, Math.cos(a) * .14], [0, a, 0]); add(chair, new THREE.IcosahedronGeometry(.032, 0), M.ink, [Math.sin(a) * .265, .034, Math.cos(a) * .265]); }

// ---------- personagem ----------
const body = new THREE.Group(); body.position.set(.04, 0, -.27); body.rotation.y = CE ? 0 : -.2; scene.add(body); chair.position.copy(body.position); chair.rotation.y = CE ? -.06 : -.28; blob(.04, -.2, 1, 1, .6);
const torso = new Limb(body, 8, 12, M.tee, null, true), waist = new Limb(body, 3, 10, M.skin), hips = new Limb(body, 4, 10, M.denim), neck = new Limb(body, 3, 8, M.skin);
const legs = [-1, 1].map(s => ({ s, l: new Limb(body, 8, 9, M.denim), shoe: new THREE.Group() }));
legs.forEach(L => { body.add(L.shoe); const g = L.shoe;
  const sr = (z, w, y, h) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
  loft(g, [sr(-.095, .001, .06, .001), sr(-.095, .035, .062, .036), sr(-.05, .046, .072, .046), sr(.03, .05, .068, .042), sr(.1, .055, .052, .028), sr(.15, .042, .044, .018), sr(.155, .001, .042, .001)], 8, M.shoe, .6);
  loft(g, [sr(-.105, .001, .018, .001), sr(-.105, .042, .018, .018), sr(0, .056, .018, .018), sr(.1, .062, .018, .018), sr(.165, .046, .02, .018), sr(.168, .001, .02, .001)], 8, M.white, .4);
  for (let i = 0; i < 4; i++) add(g, box(.056 - i * .002, .007, .011), M.white, [0, .112 - i * .009, .0 + i * .024], [.35, 0, 0]);
 });
const arms = [-1, 1].map(s => { const a = { s, l: new Limb(body, 7, 7, M.skin), sl: new Limb(body, ST.jacket ? 8 : 4, 8, M.sleeve), hand: new THREE.Group(), f: [] }; body.add(a.hand);
  const sr = (z, w, y, h) => ({ c: V(0, y, z), x: V(w, 0, 0), z: V(0, h, 0) });
  loft(a.hand, [sr(-.02, .02, 0, .017), sr(.02, .034, 0, .017), sr(.062, .037, -.003, .013), sr(.066, .001, -.003, .001)], 8, M.skin, .55);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set((i - 1.5) * .0185, -.002, .058); a.hand.add(g); const L = [.044, .052, .05, .038][i]; add(g, box(.0155, .016, L), M.skin, [0, 0, L / 2]); const t = new THREE.Group(); t.position.z = L - .004; g.add(t); t.rotation.x = .55; add(t, box(.014, .014, .03), M.skin, [0, 0, .013]); add(t, box(.012, .004, .014), M.nails, [0, .008, .022]); a.f.push(g); }
  const th = add(a.hand, box(.018, .018, .056), M.skin, [-s * .04, -.004, .03], [.2, -s * .55, 0]); return a; });
const rel = add(body, box(.034, .026, .03), M.pad), relF = add(rel, box(.026, .02, .006), M.lens, [0, .014, 0], [Math.PI / 2, 0, 0]); // relógio
// cabeça
const head = new THREE.Group(); body.add(head);
const hr = (y, w, d, z) => ring(y, w, d, z);
loft(head, OP ? [[.135, .001, .001, -.01], [.12, .046, .06, -.012], [.08, .071, .09, -.008], [.035, .0765, .097, -.003], [-.005, .0755, .095, .001], [-.035, .069, .088, .006], [-.062, .0565, .074, .015], [-.084, .0405, .053, .029], [-.0985, .024, .031, .045], [-.1055, .0105, .014, .053], [-.1075, .001, .001, .053]].map(([y, w, d, z]) => { const k = y < -.02 ? 1 + (OP.queixo - 1) * Math.min(1, (-.02 - y) / .06) : 1; return hr(y, w * k, d, z); }) : [hr(.135, .001, .001, -.01), hr(.12, .046, .06, -.012), hr(.08, .073, .092, -.008), hr(.03, .079, .099, -.002), hr(-.012, .077, .095, .002), hr(-.05, .068, .083, .01), hr(-.085, .05, .06, .026), hr(-.108, .03, .034, .042), hr(-.112, .001, .001, .04)], 14, M.face).geometry.attributes.uv.array.forEach((_, i, a) => { if (i % 2) a[i] = 1 - (.135 - head.children[0].geometry.attributes.position.getY(i >> 1)) / .247; });
if (RL) { REAL.esculpe(head.children[0].geometry, OP); REAL.olhos(head, mat({ color: OP ? '#C9907E' : '#C08A76', roughness: .5 }), mat, OP); } else
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .028, .092, -.016, -.03, .086, .016, -.03, .086, 0, -.022, .122], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.5, .9, .3, .5, .7, .5, .5, .3], 2)); g.setIndex([0, 1, 3, 0, 3, 2, 1, 2, 3]); g.computeVertexNormals(); add(head, g, M.skin); }
const glasses = new THREE.Group(); head.add(glasses);
for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .036, .02, .098); g.rotation.y = s * .32; g.rotation.z = s * .12; glasses.add(g); add(g, new THREE.SphereGeometry(1, 9, 5), M.lens, null, null, [.031, .0185, .009]); add(g, new THREE.TorusGeometry(.03, .0038, 4, 10), M.chrome, [0, 0, .001], null, [1.04, .66, 1]); add(glasses, box(.004, .006, .1), M.chrome, [s * .075, .026, .04], [0, -s * .12, 0]); }
add(glasses, box(.016, .005, .006), M.chrome, [0, .024, .108]);
for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(.014, .003, 4, 8), M.chrome, [s * .08, -.06, .0], [0, Math.PI / 2, 0]);
if (OP) { glasses.clear(); const o = OP.oculos, fm = mat({ color: o.cor, metalness: o.metal ? 1 : 0, roughness: o.metal ? .2 : .22, clearcoat: o.metal ? 0 : 1, clearcoatRoughness: .05 }); M.lens.color.set(o.lente); M.lens.opacity = o.op || .38;
  for (const s of [-1, 1]) { const { fr, le } = CORPO.armacao(o.w, o.h, o.r, o.t, o.p, o.cat || 0), g = new THREE.Group(); g.position.set(s * (o.w / 2 + o.t + .0068), .0145, .1015); g.rotation.y = s * .26; g.scale.x = s; glasses.add(g); add(g, fr, fm); add(g, le, M.lens).castShadow = false; const hx = s * (o.w + o.t * 2 + .0075), a = V(hx - s * .003, .0145 + o.h * .28, .0905), b = V(s * .084, .016, -.005), h = add(glasses, box(o.metal ? .0022 : .0045, o.metal ? .003 : .0085, a.distanceTo(b)), fm); h.position.copy(a).lerp(b, .5); h.lookAt(0, 0, 0); h.quaternion.setFromUnitVectors(V(0, 0, 1), a.clone().sub(b).normalize()); }
  add(glasses, new THREE.TorusGeometry(.0088, o.metal ? .0012 : .0024, 8, 20, Math.PI), fm, [0, .0155, .1072], null, [.95, .55, 1]); }
// cabelo liso: casca penteada da testa até o elástico + rabo de cavalo
const HC = V(0, .025, -.005), HR = V(.09, .126, .113), tieDir = V(0, .62, -.66).normalize();
for (const base of RL && PS.couro ? [0, 1] : [0]) { const nr = RL ? 28 : 8, seg = RL ? 160 : 22, g = loftGeo(nr, seg), p = g.attributes.position, A = V(); let k = 0;
  const hem = az => { const d = Math.abs(az) / Math.PI; const q = base ? [[0, .1], [.13, .096], [.2, .074], [.29, .036], [.38, -.005], [.48, -.055], [.62, -.07], [1, -.09]] : RL ? [[0, .098], [.12, .097], [.27, .066], [.38, .0], [.48, -.055], [.62, -.07], [1, -.09]] : [[0, .098], [.12, .098], [.3, .07], [.42, .015], [.5, -.03], [.62, -.05], [1, -.085]]; let i = 0; while (i < q.length - 2 && d > q[i + 1][0]) i++; return lerp(q[i][1], q[i + 1][1], (d - q[i][0]) / (q[i + 1][0] - q[i][0])); };
  for (let i = 0; i < nr; i++) for (let j = 0; j <= seg; j++) { const az = (j % seg) / seg * Math.PI * 2 - Math.PI, sy = (hem(az) - HC.y) / HR.y, c = Math.sqrt(Math.max(0, 1 - sy * sy)), h = V(Math.sin(az) * c, sy, Math.cos(az) * c), t = i / (nr - 1), om = Math.acos(Math.max(-1, Math.min(1, tieDir.dot(h)))), so = Math.sin(om) || 1;
    A.copy(tieDir).multiplyScalar(Math.sin((1 - t) * om) / so).addScaledVector(h, Math.sin(t * om) / so).normalize(); const e = 1 + (RL ? .012 - .03 * t ** 12 + (.004 * Math.sin(az * 19) + .003 * Math.sin(az * 47 + 1)) * (1 - t * .6) : i == nr - 1 ? -.02 : .015 + .012 * Math.sin(j * 2.1)); p.setXYZ(k++, HC.x + A.x * HR.x * e * (1 - base * .012), HC.y + A.y * HR.y * e * (1 - base * .012), HC.z + A.z * HR.z * e * (1 - base * .012)); }
  g.computeVertexNormals(); add(head, g, RL && !base ? M.casca : M.hair); }
if (OP) { const fio = (P, r) => { const st = new Limb(head, P.length, OP.fino ? -8 : 5, M.hair); st.set(P, P.map((_, i) => { const k = i / (P.length - 1); return r * (i ? 1 : .1) * (.55 + .75 * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - k * .35)) * (i === P.length - 1 ? .12 : 1); })); };
  for (const s of [-1, 1]) for (let i = 0; i < OP.mechas * (OP.fino ? 5 : 2.4); i++) { const u = rnd(), v = rnd(), L = OP.compr * (.72 + .4 * rnd()), b = (u - .5) * .014, c = (v - .5) * .012; fio([V(s * (.02 + u * .016), .124 - u * .004, .056 + v * .012), V(s * (.03 + u * .012), .113 + v * .004, .08 - u * .006), V(s * (.05 + b), .094 + c, .096 + v * .004), V(s * (.0725 + b * .8), .05 + c, .092 + v * .005), V(s * (.081 + b * .7), .0, .083 + c), V(s * (.081 + b), -.045 * L, .079 + c), V(s * (.074 + b * 1.4), -.09 * L, .08 + c * 1.6), V(s * (.066 + b * 2.4), -.13 * L, .084 + c * 2.4)], OP.fino ? .0013 + .001 * rnd() : .002 + .0014 * rnd()); }
  if (!OP.franja) for (let i = 0; i < 150; i++) { const u = (i / 149) * 2 - 1, a = Math.abs(u), j = rnd() - .5, k = rnd(); fio([V(u * .052, .122 + j * .002 - a * a * .012, .056 - a * .012), V(u * .054, .1155 - a * a * .012, .077 - a * a * .012), V(u * .055 + j * .003, .104 - k * .007 - a * a * .008, .0905 - a * a * .016), V(u * .056 + j * .006, .0985 - k * .011 - a * a * .008, .0925 - a * a * .017)].reverse(), .0013); }
  if (OP.fino) for (const s of [-1, 1]) for (let i = 0; i < 70; i++) { const u = i / 69, j = rnd() - .5, k = rnd(), z = .072 - u * .075; fio([V(s * .074, .096 - u * .01, z - .028), V(s * (.0865 + j * .002), .07, z - .008), V(s * (.0875 + j * .003), .035, z), V(s * (.086 + j * .003), .0 - k * .012, z - .002 + j * .006), V(s * (.0825 + j * .003), -.032 - k * .03, z - .006 + j * .01)], .0019); }
  const NF = OP.fino ? 150 : 64; if (OP.franja) for (let i = 0; i < NF; i++) { const u = (i / (NF - 1)) * 2 - 1, s = Math.sign(u || 1), a = Math.abs(u), j = rnd() - .5; fio([V(u * .026, .131 - a * a * .006 + j * .004, .044 + j * .01), V(u * .037, .122 - a * a * .007 + j * .002, .074 - a * .006), V(u * .05 + j * .003, .1 - a * .004, .0985 - a * .012), V(u * .062 + s * .004 + j * .005, .072, .103 - a * .02), V(u * .066 + s * (.008 + a * .006) + j * .008, .05 - a * .012 + j * .008, .1035 - a * .026)], OP.fino ? .0019 : .0032); } }
else for (const s of [-1, 1]) { const st = new Limb(head, 6, 5, M.hair); st.set([V(s * .03, .112, .082), V(s * .062, .085, .09), V(s * .086, .03, .078), V(s * .09, -.03, .07), V(s * .082, -.085, .07), V(s * .07, -.115, .076)], [[.008, .006], [.013, .007], [.013, .007], [.011, .006], [.008, .005], [.001, .001]]); }
const tieP = V(0, .118, -.094); add(head, new THREE.TorusGeometry(.026, .013, 5, 9), M.pink, [0, .124, -.1], [-.75, 0, 0]);
const tail = new Limb(head, 9, 8, M.hair);
function setTail(sw, lift) { const P = [tieP.clone(), V(.004, .15, -.128), V(.02, .163, -.168), V(.046, .145, -.205), V(.07, .09, -.222), V(.085, .02, -.222), V(.092, -.06, -.212), V(.088, -.14, -.2), V(.078, -.215, -.188)]; P.forEach((p, i) => { const k = (i / 8) ** 1.5; p.x += sw * k; p.y += lift * k; p.z -= Math.abs(lift) * k; }); tail.set(P, [[.016, .016], [.03, .028], [.042, .036], [.05, .042, .05], [.053, .043, .07], [.05, .04, .08], [.043, .034, .08], [.03, .022, .08], [.002, .002]]); }
// fone prata com rosa
const ph = new THREE.Group(); head.add(ph); ph.position.set(0, .012, .0); add(ph, new THREE.TorusGeometry(.122, .009, 4, 12, Math.PI), M.chrome, [0, .02, 0], null, [.94, 1.05, 2.4]); add(ph, new THREE.TorusGeometry(.112, .007, 4, 9, Math.PI * .5), M.pink, [0, .02, 0], [0, 0, Math.PI * .25], [.98, 1.05, 2.4]);
for (const s of [-1, 1]) { add(ph, new THREE.CylinderGeometry(.043, .043, .026, 10), M.pink, [s * .1, -.002, 0], [0, 0, Math.PI / 2]); add(ph, new THREE.CylinderGeometry(.036, .046, .024, 10), M.chrome, [s * .123, -.002, 0], [0, 0, -s * Math.PI / 2]); add(ph, new THREE.CylinderGeometry(.021, .021, .006, 8), M.pink, [s * .137, -.002, 0], [0, 0, Math.PI / 2]); }
if (ST.goggles) for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .04, .128, .078); g.rotation.set(-.75, s * .25, 0); head.add(g); add(g, new THREE.CylinderGeometry(.031, .035, .042, 10), M.pad, [0, 0, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(.029, .005, 4, 10), M.chrome, [0, 0, .021]); add(g, new THREE.CircleGeometry(.027, 10), mat({ color: '#22456E', roughness: .08, clearcoat: 1 }, true), [0, 0, .0225]); add(g, box(.02, .014, .03), M.pad, [s * .036, .006, 0]); }
if (ST.goggles) add(head, new THREE.TorusGeometry(.098, .008, 4, 14), M.pad, [0, .1, -.014], [Math.PI / 2 - .3, 0, 0], [.98, 1.18, 1.6]);
if (ST.round) glasses.children.forEach(o => { if (o.isGroup) o.scale.set(1, 1.5, 1); });

// ---------- luz ----------
scene.add(new THREE.HemisphereLight(...ST.hemi));
let ceuL = null;
const sun = new THREE.DirectionalLight(ST.sun[0], ST.sun[1]); sun.position.set(...ST.sun[2]); sun.target.position.set(0, .5, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 9 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .012; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(...ST.rim); rim.position.set(-2.4, 2, -2.4); if (!RL) scene.add(rim); else { sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 14 }); sun.shadow.radius = 1.5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .006; ceuL = new THREE.DirectionalLight('#fff', 1); ceuL.castShadow = true; ceuL.target.position.set(0, .5, 0); ceuL.shadow.mapSize.set(1024, 1024); Object.assign(ceuL.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .5, far: 12 }); ceuL.shadow.radius = 4; ceuL.shadow.bias = -.001; ceuL.shadow.normalBias = .01; scene.add(ceuL, ceuL.target); }
const glow = new THREE.PointLight(ST.glow[0], ST.glow[1], 1.6, 1.6); glow.position.set(0, .26, -.34); crt.add(glow);

// ---------- tela do computador ----------
const P3 = []; { const n = 3; for (let i = 0; i < n; i++) { const a = i * Math.PI / 3; const c = Math.cos(a), s = Math.sin(a), w = .2, d = .2; const q = []; for (const z of [-d, d]) for (const [u, v] of [[-1, -w], [1, -w], [1, w], [-1, w]]) q.push([u * c - v * s, u * s + v * c, z]); P3.push(q); } }
const LAY = ['Asterisco', 'Brilho', 'Sombra', 'Grid', 'Fundo'];
function drawScreen(t) {
  if (SIT.tela) { sg.save(); SIT.tela(sg, t, { w: 256, h: 200, ST }); sg.restore(); scrT.needsUpdate = true; return; }
  const g = sg, B = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, X = (s, x, y, c = '#c9c9c9', z = 7) => { g.fillStyle = c; g.font = z + 'px Arial, sans-serif'; g.fillText(s, x, y); };
  B('#282828', 0, 0, 256, 200); B('#3a3a3a', 0, 0, 256, 12); B('#001E36', 2, 1, 12, 10); X('Ps', 4, 9, '#31A8FF', 8); ['Arquivo', 'Editar', 'Imagem', 'Camada', 'Filtro'].forEach((m, i) => X(m, 20 + i * 31, 9));
  B('#454545', 0, 12, 256, 11); for (let i = 0; i < 5; i++) B(i % 2 ? '#5d5d5d' : '#2f2f2f', 18 + i * 24, 15, 18, 5); B('#333', 14, 23, 172, 10); B('#4a4a4a', 14, 23, 84, 10); X('conceito.psd @ 100%', 18, 31, '#ddd', 6.5);
  B('#3d3d3d', 0, 23, 14, 177); for (let i = 0; i < 11; i++) { const y = 28 + i * 12, on = i == Math.floor(t / 1.5) % 8; if (on) B('#1f1f1f', 1, y - 2, 12, 11); g.strokeStyle = g.fillStyle = on ? '#fff' : '#bdbdbd'; g.lineWidth = 1; [() => { g.beginPath(); g.moveTo(4, y); g.lineTo(4, y + 7); g.lineTo(9, y + 5); g.fill(); }, () => g.strokeRect(3.5, y + .5, 7, 6), () => { g.beginPath(); g.arc(7, y + 3.5, 3, 0, 5); g.stroke(); }, () => { g.beginPath(); g.moveTo(3, y + 7); g.lineTo(10, y); g.stroke(); }, () => X('T', 4, y + 7, on ? '#fff' : '#bdbdbd', 9)][i % 5](); } B('#fff', 6, 169, 7, 7); B(ST.art[1], 2, 165, 7, 7);
  // arte aberta
  const ax = 40, ay = 41, aw = 120, ah = 150, q = g.createLinearGradient(0, ay, 0, ay + ah); q.addColorStop(0, ST.artBg[0]); q.addColorStop(1, ST.artBg[1]); B('#1b1b1b', 14, 33, 172, 167); g.fillStyle = q; g.fillRect(ax, ay, aw, ah);
  g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); const gl = g.createRadialGradient(100, 112, 4, 100, 112, 66); gl.addColorStop(0, ST.art[4]); gl.addColorStop(1, ST.art[4] + '00'); g.fillStyle = gl; g.fillRect(ax, ay, aw, ah);
  const r = t / DUR * Math.PI * 4, cy = Math.cos(r), sy = Math.sin(r), cx = Math.cos(.35), sx = Math.sin(.35), pr = p => { let x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cx - z * sx; z = p[1] * sx + z * cx; const k = 50 * 4 / (4 + z); return [100 + x * k, 112 + y * k, z]; };
  const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]], fs = []; P3.forEach(o => { const s = o.map(pr); F.forEach((f, i) => fs.push({ i, p: f.map(k => s[k]), z: f.reduce((a, k) => a + s[k][2], 0) })); }); fs.sort((a, b) => b.z - a.z);
  for (const f of fs) { g.fillStyle = ST.art[f.i]; g.beginPath(); f.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); } g.restore();
  g.strokeStyle = '#7cc4ff'; g.lineWidth = 1; g.setLineDash([3, 2]); g.strokeRect(46.5, 60.5, 107, 104); g.setLineDash([]); for (const [x, y] of [[46, 60], [153, 60], [46, 164], [153, 164], [100, 60], [100, 164]]) B('#fff', x - 1, y - 1, 4, 4);
  // painéis: cor e camadas
  B('#474747', 186, 23, 70, 177); X('Cor', 190, 31); g.fillStyle = ST.art[1]; g.fillRect(190, 35, 50, 40); let k = g.createLinearGradient(190, 0, 240, 0); k.addColorStop(0, '#fff'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(190, 35, 50, 40); k = g.createLinearGradient(0, 35, 0, 75); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(190, 35, 50, 40);
  k = g.createLinearGradient(0, 35, 0, 75); ['#f00', '#f0f', '#00f', '#0ff', '#0f0', '#ff0', '#f00'].forEach((c, i) => k.addColorStop(i / 6, c)); g.fillStyle = k; g.fillRect(244, 35, 7, 40); g.strokeStyle = '#fff'; g.beginPath(); g.arc(224 + 8 * Math.sin(t * Math.PI / 3), 50 + 6 * Math.cos(t * Math.PI / 3), 3, 0, 7); g.stroke();
  X('Camadas', 190, 87); LAY.forEach((n, i) => { const y = 92 + i * 19, on = i == Math.floor(t / 2.4) % 5; B(on ? '#6a6a6a' : '#525252', 187, y, 68, 18); B('#ddd', 189, y + 7, 4, 3); B([ST.art[0], ST.art[4], '#222', '#999', ST.artBg[0]][i], 196, y + 2, 14, 14); X(n, 213, y + 11, '#eee', 6.5); });
  const mx = 100 + Math.sin(t * Math.PI * 2 / 3) * 34, my = 112 + Math.sin(t * Math.PI * 2 / 1.5) * 18; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx, my + 11); g.lineTo(mx + 3, my + 8); g.lineTo(mx + 8, my + 8); g.closePath(); g.fill(); g.stroke();
  scrT.needsUpdate = true;
}

// ---------- fundos e cenários ----------
let ceuM = null, front = null, back = null, post = null;
function bgTex(draw) { const t = tex(W, H, draw); scene.background = t; }
if (ST.bg === 'liso') scene.background = new THREE.Color(ST.bgc[0]);
if (ST.bg === 'raios') bgTex((g, w, h) => { const [G, P] = ST.bgc; g.fillStyle = G; g.fillRect(0, 0, w, h); const cx = w * .47, cy = h * .36; for (const [a, L, w0, w1] of [[-1.98, .62, .11, .34], [-1.02, .5, .1, .25], [-.12, .8, .12, .2], [.98, .95, .13, .36], [2.02, .9, .13, .3], [3.1, .7, .12, .2]]) { const c = Math.cos(a), k = Math.sin(a), l = L * h, q = g.createLinearGradient(cx, cy, cx + c * l, cy + k * l); q.addColorStop(.1, P + '00'); q.addColorStop(.38, P + '66'); q.addColorStop(.85, P); g.fillStyle = q; g.beginPath(); for (const [d, o] of [[0, -w0], [l, -w1], [l, w1], [0, w0]]) g.lineTo(cx + c * d - k * o * w, cy + k * d + c * o * w); g.fill(); } });
if (ST.bg === 'petalas') bgTex((g, w, h) => { const d = g.createImageData(w, h), C = ST.bgc.map(c => new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace)), S = [0, .3, .58, .8, 1.08], cx = w * .5, cy = h * .98;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - cx) / w, dy = (cy - y) / w, a = Math.atan2(dx, dy), n = Math.PI / 6.5, f = a / n - Math.round(a / n), r = Math.hypot(dx, dy) / 2.0 * (1 + f * f * 1.25); let i = 0; while (i < 3 && r > S[i + 1]) i++; const k = ease((r - S[i]) / (S[i + 1] - S[i])), o = (y * w + x) * 4; ['r', 'g', 'b'].forEach((c, j) => d.data[o + j] = 255 * lerp(C[i][c], C[i + 1][c], k)); d.data[o + 3] = 255; } g.putImageData(d, 0, 0); });
const dome = draw => { const m = new THREE.Mesh(new THREE.SphereGeometry(35, 64, 40), new THREE.MeshBasicMaterial({ map: tex(1024, 512, draw), side: THREE.BackSide })); m.material.map.magFilter = m.material.map.minFilter = THREE.LinearFilter; m.position.y = 1; scene.add(m); };
function predio(p, x, z, w, h, s) { const t = tex(48, 96, (g, W2, H2) => { g.fillStyle = '#8C88C8'; g.fillRect(0, 0, W2, H2); for (let y = 4; y < H2 - 4; y += 9) for (let q = 3; q < W2 - 4; q += 8) { g.fillStyle = rnd() > .82 ? '#FFF6D8' : '#221C66'; g.fillRect(q, y, 5, 5); } noise(g, W2, H2, 14); }); const m = new THREE.Mesh(box(w, h, w), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, h / 2 - 9, z); m.rotation.y = s; p.add(m); }
if (ST.scene === 'varanda') {
  floor.visible = false; back = new THREE.Group(); front = new THREE.Group(); scene.add(back, front); const E = new THREE.Group(); scene.add(E);
  dome((g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h * .55); q.addColorStop(0, '#07063A'); q.addColorStop(1, '#2C3CCB'); g.fillStyle = q; g.fillRect(0, 0, w, h); blotch(g, w, h * .5, 26, 'rgba(110,140,255,.3)', 60); g.fillStyle = '#EAF2FF'; for (let i = 0; i < 120; i++) g.fillRect(rnd() * w, rnd() * h * .48, 2, 2); });
  const wall = tex(128, 128, (g, w, h) => { g.fillStyle = '#C4C0DC'; g.fillRect(0, 0, w, h); blotch(g, w, h, 26, 'rgba(90,80,150,.2)', 26); g.fillStyle = '#2A2360'; g.fillRect(0, 62, w, 2); g.fillRect(63, 0, 2, h); noise(g, w, h, 18); }), tile = tex(64, 64, (g, w, h) => { g.fillStyle = '#C9C5DE'; g.fillRect(0, 0, w, h); blotch(g, w, h, 8, 'rgba(100,90,160,.25)', 18); g.fillStyle = '#4A4490'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); noise(g, w, h, 16); }, [13, 13]);
  const fl = add(E, new THREE.PlaneGeometry(6.6, 6.6), mat({ map: tile, roughness: .5 }), [0, -.002, .6], [-Math.PI / 2, 0, 0]); fl.castShadow = false;
  const wm = mat({ map: wall }), bw = add(back, box(3, 3.4, .12), wm, [-2.2, 1.7, -1.75]), sw = add(E, box(.12, 3.4, 5), wm, [-1.95, 1.7, 1.2]); bw.castShadow = sw.castShadow = false;
  const rail = mat({ color: '#B9B4DC', flatShading: true }), corr = (p, x, z, L, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); add(g, box(L, .08, .14), rail, [0, .98, 0]); add(g, box(L, .05, .07), rail, [0, .72, 0]); add(g, box(L, .12, .12), rail, [0, .06, 0]); for (let i = 0; i <= L / .45; i++) add(g, box(.07, .95, .07), rail, [-L / 2 + i * .45, .5, 0]); };
  corr(back, 1.4, -1.75, 4.2, 0); corr(front, .4, 2.6, 5, 0);
  const vent = tex(64, 48, (g, w, h) => { g.fillStyle = '#D5D2E2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17123F'; g.beginPath(); g.arc(24, 24, 18, 0, 7); g.fill(); g.strokeStyle = '#6E68A8'; for (let r = 4; r < 18; r += 4) { g.beginPath(); g.arc(24, 24, r, 0, 7); g.stroke(); } g.fillStyle = '#17123F'; for (let y = 8; y < 40; y += 4) g.fillRect(48, y, 12, 2); noise(g, w, h, 14); });
  for (const [x, y] of [[-1.22, 1.98], [-1.22, 1.42]]) { add(back, box(.78, .52, .3), M.plastic, [x, y, -1.5]); add(back, new THREE.PlaneGeometry(.76, .5), mat({ map: vent }), [x, y, -1.345]); }
  for (const [x, z, w, h, s] of [[-6.4, -17, 2.6, 11.6, .5], [-3.2, -20, 3, 10.4, .3], [-11, -25, 4, 10.6, .2]]) predio(back, x, z, w, h, s); for (const [x, z, w, h, s] of [[2, 19, 4, 13, .3], [-3, 23, 4, 12, .1], [7, 21, 4, 14, 0]]) predio(front, x, z, w, h, s);
  const lamp = new THREE.PointLight('#fff2dc', 4, 4, 1.5); lamp.position.set(-.95, 2.55, -1.1); back.add(lamp); add(back, box(.5, .06, .08), new THREE.MeshBasicMaterial({ color: '#fff' }), [-.95, 2.6, -1.66]);
}
if (ST.scene === 'deserto') {
  floor.visible = false; back = new THREE.Group(); front = new THREE.Group(); scene.add(back, front);
  if (RL) { REAL.ceu(scene, renderer); REAL.chao(scene, renderer); } else dome((g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h * .5); const K = ST.ceu || ['#1F3E70', '#3F6399', '#9DB4CC']; q.addColorStop(0, K[0]); q.addColorStop(.7, K[1]); q.addColorStop(1, K[2]); g.fillStyle = q; g.fillRect(0, 0, w, h); for (const [c, y, a] of [[(ST.monte || ['#8297B8'])[0], 7, 5], [(ST.monte || [0, '#7C7488'])[1], 3, 3]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h / 2 + 24); for (let x = 0; x <= w; x += 8) g.lineTo(x, h / 2 - y - a * Math.sin(x * .03 + y) * Math.sin(x * .011)); g.lineTo(w, h / 2 + 24); g.fill(); } });
  if (!RL) { const sand = tex(256, 256, (g, w, h) => { g.fillStyle = (ST.areia || ['#B38F6C'])[0]; g.fillRect(0, 0, w, h); blotch(g, w, h, 40, (ST.areia || [])[1] || 'rgba(110,70,40,.3)', 30); blotch(g, w, h, 30, (ST.areia || [])[2] || 'rgba(240,190,140,.3)', 24); noise(g, w, h, 30); }, [10, 10]); const gr = add(scene, new THREE.PlaneGeometry(70, 70), mat({ map: sand, roughness: 1 }), [0, -.002, 0], [-Math.PI / 2, 0, 0]); gr.castShadow = false; }
  const wood = mat({ color: ST.madeira || '#4A2F22', flatShading: true, ...(RL ? { bumpMap: BP.madeira, bumpScale: 6 } : {}) }), MO = [[], []], wire = mat({ color: '#1a1a1c' }), bush = mat({ color: ST.mato || '#59683A', flatShading: true });
  const linha = (p, pts) => { pts.forEach(([x, z], i) => { add(p, new THREE.CylinderGeometry(.07, .1, 4.2, 6), wood, [x, 2.1, z]); add(p, box(1.5, .1, .1), wood, [x, 3.8, z], [0, .5, 0]); add(p, new THREE.CylinderGeometry(.14, .14, .4, 7), M.chrome, [x + .25, 3.3, z]); if (i) for (const o of [-.6, 0, .6]) { const a = V(pts[i - 1][0] + o, 3.86, pts[i - 1][1]), b = V(x + o, 3.86, z), m = a.clone().lerp(b, .5); m.y -= .35; add(p, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 8, .012, 3), wire); } }); };
  linha(back, [[2.2, -2], [-1.1, -5.5], [-4.3, -10], [-8.4, -16], [-14, -24]]); linha(front, [[-3.5, 5], [.5, 8], [5, 11]]);
  for (let i = 0; i < 34; i++) { const z = (i % 2 ? 1 : -1) * (4 + rnd() * 16), r = .14 + rnd() * .3; if (RL) { MO[z > 0 ? 1 : 0].push([(rnd() - .5) * 18, z, r * 1.3]); rnd(); rnd(); } else add(z > 0 ? front : back, new THREE.IcosahedronGeometry(r, 0), bush, [(rnd() - .5) * 18, r * .5, z], [rnd() * 3, rnd() * 3, 0], [1.3, .8, 1]); }
  if (RL) { REAL.moitas(back, MO[0]); REAL.moitas(front, MO[1]); }
  const road = RL ? {} : add(back, new THREE.PlaneGeometry(60, 2), mat({ color: ST.pista || '#5A5658' }), [0, .004, -10], [-Math.PI / 2, 0, .1]); road.castShadow = false;
  const st = tex(96, 48, (g, w, h) => { g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); g.fillStyle = (ST.placa || ['#F0562A'])[0]; g.fillRect(5, 5, w - 10, h - 10); g.fillStyle = (ST.placa || [0, '#16171a'])[1]; const LT = SIT.letreiro || '24H'; let fz = 28; do g.font = `bold ${fz}px Arial`; while (g.measureText(LT).width > w - 16 && --fz > 8); g.textAlign = 'center'; g.fillText(LT, w / 2, 24 + fz * .357); }); add(back, new THREE.CylinderGeometry(.05, .05, 2.2, 6), M.pad, [-3.3, 1.1, -4.5]); const pl = add(back, box(1.25, .62, .16), M.pad, [-3.3, 2.3, -4.5], [0, .3, 0]); add(pl, new THREE.PlaneGeometry(1.2, .58), RL ? new THREE.MeshBasicMaterial({ map: st, color: new THREE.Color(2.6, 2.6, 2.6) }) : mat({ map: st }), [0, 0, .082]);
  if (CE) back.rotation.y = .42;
  if (RL) { const L = new THREE.PointLight('#ff5a4a', 7, 9, 1.8); L.position.set(-3.1, 2.2, -3.9); back.add(L); const P = new THREE.Group(); P.rotation.y = -.42; back.add(P); const T = V(-3.7, 2.62, -4.0), A = V(-3.6, 0, -3.7); const br = add(P, new THREE.CylinderGeometry(.022, .022, .74, 12), M.ink, [-3.47, 2.74, -4.29]); br.quaternion.setFromUnitVectors(V(0, 1, 0), V(-.45, -.05, .57).normalize()); add(P, new THREE.CylinderGeometry(.05, .15, .13, 24), M.ink, [-3.7, 2.68, -4]); add(P, new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 7.4, 4.4) }), [-3.7, 2.61, -4]).castShadow = false; REAL.feixe(P, T, A, '#ffd09a'); const S = new THREE.SpotLight('#ffd09a', 34, 8, .36, .8, 1.8); S.position.copy(T); S.target.position.copy(A); P.add(S, S.target); }
}
if (SIT.cenario) { floor.visible = false; back = new THREE.Group(); front = new THREE.Group(); scene.add(back, front); if (RL && SIT.ceu !== false) ceuM = REAL.ceu(scene, renderer, LZ.entardecer || 0); if (RL && SIT.chao === 'terra') REAL.chao(scene, renderer); }
const lanche = new THREE.Group(); scene.add(lanche);
if (ST.food) {
  const L = new THREE.Group(); L.position.set(...(CE ? [.6, DT, .5] : [.02, DT, .5])); L.scale.setScalar(1.25); lanche.add(L); const pao = mat({ color: '#C47A34', roughness: .4, flatShading: true }), papel = new THREE.CircleGeometry(.105, RL ? 60 : 9), pp = papel.attributes.position; for (let i = 1; i < pp.count; i++) pp.setZ(i, RL ? .02 + .012 * Math.sin(i * .9) * Math.sin(i * .31) : .012 + rnd() * .03); papel.computeVertexNormals(); papel.userData.fixa = true; add(L, papel, M.white, [0, .003, 0], [-Math.PI / 2, 0, 0]);
  loft(L, [ring(.028, .05, .05), ring(.02, .056, .056), ring(.006, .052, .052)], 10, pao); loft(L, [ring(.044, .058, .058, 0, 0, .06), ring(.028, .06, .06, 0, 0, .06)], 10, mat({ color: '#4A2416', flatShading: true })); loft(L, [ring(.053, .066, .066, 0, 0, .12), ring(.044, .064, .064, 0, 0, .12)], 11, mat({ color: '#6E9A38', flatShading: true })); loft(L, [ring(.1, .001, .001), ring(.096, .028, .028), ring(.08, .05, .05), ring(.054, .059, .059)], 10, pao); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .008 + i * .0032; add(L, box(.006, .004, .004), M.white, [Math.sin(a) * r, .1 - r * r * 9, Math.cos(a) * r], [0, a, 0]); }
}
const OBJ = { mesa: desk, monitor: crt, cacto: cac, adesivo, gabinete: tow, teclado: kb, mouse, pad: mpad, cabo, revistas, lata: can, cadeira: chair, lanche, fone: ph, oculos: glasses };
const CTX = { THREE, scene, fundo: back, frente: front, add, box, loft, ring, mat, M, tex, noise, blotch, V, rnd, domo: dome, DT, RL, estilo: EST, ST, OBJ, body, head, cam, maoD: arms[0].hand, maoE: arms[1].hand, sol: sun, luzCeu: LC, malha: CORPO.malha, SUN: REAL.SUN, ceuM, telaTex: scrT, asfalto: REAL.asfalto, feixe: REAL.feixe, moitas: REAL.moitas, mem: {} };
for (const k of SIT.esconder || []) { if (!OBJ[k]) throw new Error('objeto desconhecido em esconder: ' + k); OBJ[k].visible = false; }
if (SIT.cenario) SIT.cenario(CTX);
// ---------- acabamento ----------
if (ST.post) { const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const head = `uniform sampler2D t; varying vec2 vUv; const vec2 R=vec2(${W}.,${H}.); vec3 S(vec2 p){vec3 c=max(texture2D(t,p).rgb,0.); return pow(min(c,1.),vec3(1./2.2));} float L(vec3 c){return dot(c,vec3(.3,.59,.11));}`;
  const noite = `float B(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y;float a=mod(x+y*2.,4.);vec2 q=mod(p,2.),r=floor(p/2.);float m=mod(q.x*2.+q.y*3.,4.),n=mod(r.x*2.+r.y*3.,4.);return (m*4.+n+.5)/16.;}
    void main(){vec3 c=S(vUv);float l=L(c);vec3 k=l<.35?mix(vec3(.02,.01,.14),vec3(.2,.16,.74),l/.35):l<.72?mix(vec3(.2,.16,.74),vec3(.62,.58,.96),(l-.35)/.37):mix(vec3(.62,.58,.96),vec3(1.,.97,.95),(l-.72)/.28);float s=smoothstep(.12,.4,c.r-c.b);c=mix(k,c*vec3(1.05,.85,1.15),max(.18,s*.85));float N=7.;c=floor(c*N+B(gl_FragCoord.xy))/N;gl_FragColor=vec4(c,1.);}`;
  const pintura = `void main(){vec3 best=vec3(0.);float mv=1e9;const int r=4;for(int q=0;q<4;q++){vec2 s=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.);vec3 m=vec3(0.),v=vec3(0.);for(int i=0;i<=r;i++)for(int j=0;j<=r;j++){vec3 c=S(vUv+vec2(float(i),float(j))*s/R);m+=c;v+=c*c;}float n=float((r+1)*(r+1));m/=n;v=abs(v/n-m*m);float e=v.r+v.g+v.b;if(e<mv){mv=e;best=m;}}
    float l=L(best);best=mix(best,floor(best*9.+.5)/9.,.15);best=mix(vec3(l),best,1.18);best=mix(best*vec3(${(ST.tom || [[.86, .9, 1.08]])[0].map(v => v.toFixed(2))}),best*vec3(${(ST.tom || [0, [1.05, 1, .93]])[1].map(v => v.toFixed(2))}),smoothstep(.2,.65,l));best=pow(best,vec3(1.12));gl_FragColor=vec4(best,1.);}`;
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: head + (ST.post === 'noite' ? noite : pintura), depthTest: false, toneMapped: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); post = { rt, scene: sc, cam: new THREE.Camera() }; }
// recorta o quadro em triângulos: mais triângulos onde há contorno
const RN = ST.facet ? Float32Array.from({ length: 360 * 640 }, rnd) : null;
function facetar() {
  const d = octx.getImageData(0, 0, W, H).data, w = W / 2, h = H / 2, L = new Float32Array(w * h * 1), P = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * 2 * W + x * 2) * 4; L[y * w + x] = d[o] * .4 + d[o + 1] * .5 + d[o + 2] * .3; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, e = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + w] - L[i - w]); if (RN[i] < Math.min(.3, Math.max(0, e - 9) * .0042) + .0035) P.push(x * 2, y * 2); }
  for (let i = 0; i <= 8; i++) P.push(i * W / 8, 0, i * W / 8, H); for (let i = 1; i < 14; i++) P.push(0, i * H / 14, W, i * H / 14);
  const D = new Delaunay(Float64Array.from(P)), T3 = D.triangles, C = [0, 0, 0]; octx.lineWidth = 1;
  for (let i = 0; i < T3.length; i += 3) { const a = T3[i] * 2, b = T3[i + 1] * 2, c = T3[i + 2] * 2, gx = (P[a] + P[b] + P[c]) / 3, gy = (P[a + 1] + P[b + 1] + P[c + 1]) / 3; C[0] = C[1] = C[2] = 0;
    for (const [px, py] of [[gx, gy], [(gx + P[a]) / 2, (gy + P[a + 1]) / 2], [(gx + P[b]) / 2, (gy + P[b + 1]) / 2], [(gx + P[c]) / 2, (gy + P[c + 1]) / 2]]) { const o = (Math.min(H - 1, py | 0) * W + Math.min(W - 1, px | 0)) * 4; for (let k = 0; k < 3; k++) C[k] += d[o + k] / 4; }
    { const o = (Math.min(H - 1, gy | 0) * W + Math.min(W - 1, gx | 0)) * 4; if (Math.abs(C[0] - d[o]) + Math.abs(C[1] - d[o + 1]) + Math.abs(C[2] - d[o + 2]) > 60) for (let k = 0; k < 3; k++) C[k] = d[o + k]; }
    const area = Math.abs((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1])), l = (C[0] + C[1] + C[2]) / 765, fundo = Math.abs(C[0] - 70) + Math.abs(C[1] - 128) + Math.abs(C[2] - 180) < 14, j = fundo ? 0 : (RN[(i * 7) % RN.length] - .5) * Math.min(34, 10 + area * .05), hi = fundo ? 0 : Math.max(0, l - .66) * 90, lo = fundo ? 0 : Math.max(0, .36 - l) * 60;
    octx.fillStyle = octx.strokeStyle = `rgb(${C[0] + j - hi + lo * .5 | 0},${C[1] + j * .7 + hi * .35 | 0},${C[2] - j * .5 - hi * .1 + lo | 0})`; octx.beginPath(); octx.moveTo(P[a], P[a + 1]); octx.lineTo(P[b], P[b + 1]); octx.lineTo(P[c], P[c + 1]); octx.closePath(); octx.fill(); octx.stroke(); }
}

// ---------- corpo contínuo (opções) ----------
const NU = OP ? { m: {}, k: null } : null; if (OP) { const T0 = OP.tecido || {}; NU.mat = { pele: M.skin, camisa: mat({ color: OP.camisa, roughness: .85, bumpMap: BP.grao, bumpScale: 1 }), casaco: mat({ vertexColors: true, roughness: .55, bumpMap: BP.grao, bumpScale: 1.2, sheen: .4, sheenRoughness: .45, sheenColor: new THREE.Color('#ff9a90'), ...T0 }), calca: mat({ vertexColors: true, roughness: .92, bumpMap: BP.denim, bumpScale: 1.6, sheen: .2 }) }; for (const m of [M.skin]) m.map = null, m.color.set(ST.skin); NU.zip = new THREE.Group(); body.add(NU.zip); NU.dente = new THREE.InstancedMesh(OP.roupa.botao ? new THREE.SphereGeometry(.0017, 16, 10).scale(1, .5, .8) : new THREE.BoxGeometry(.0042, .0021, .0024), M.chrome, 400); NU.dente.frustumCulled = false; NU.dente.castShadow = NU.dente.receiveShadow = true; NU.zip.add(NU.dente);
  for (const L of [torso, waist, hips, neck, ...legs.map(l => l.l), ...arms.flatMap(a => [a.l, a.sl])]) body.children.filter(o => o.geometry === L.geo).forEach(o => o.visible = false); arms.forEach(a => a.hand.clear()); }
function corpoOP(J, curvas) { const t0 = performance.now(), g = CORPO.vestir(J, OP.roupa); window.__tm = performance.now() - t0; for (const k of ['pele', 'camisa', 'casaco', 'calca']) { if (!NU.m[k]) NU.m[k] = add(body, g[k], NU.mat[k]); else { NU.m[k].geometry.dispose(); NU.m[k].geometry = g[k]; } }
  arms.forEach((a, i) => { a.hand.clear(); const h = CORPO.mao(a.s, curvas[i]); add(a.hand, h.geo, M.skin); h.unhas.forEach(([p, r], k) => add(a.hand, new THREE.SphereGeometry(1, 16, 10), M.nails, [p.x, p.y + .0045 * Math.cos(r), p.z + .0045 * Math.sin(r)], [r, 0, 0], [.0044, .0016, .0068])); });
  const o = new THREE.Object3D(); let n = 0; const R0 = OP.roupa; for (const s of [-1, 1]) for (let y = R0.barra + .004; y < R0.gola - .004 && n < 396; y += R0.botao ? .034 : .0044) { const w = R0.abre(y), z = g.frente(.002 + s * (w + .004), y); if (z === null || (R0.botao && s > 0)) continue; o.position.set(.002 + s * (w > .001 ? w + .001 : .0018), y + (s > 0 ? .0022 : 0), z + .0008); o.scale.set(R0.botao ? 2.9 : 1, R0.botao ? 5.8 : 1, 1); if (R0.botao) o.position.x += s * .012; o.updateMatrix(); NU.dente.setMatrixAt(n++, o.matrix); } NU.dente.count = n; NU.dente.instanceMatrix.needsUpdate = true; }
// ---------- animação ----------
function ik(a, b, l1, l2, pole) { const d = b.clone().sub(a); let L = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { e: a.clone().addScaledVector(d, x).addScaledVector(p, h), w: a.clone().addScaledVector(d, L) }; }
const mix = (a, b, t) => a.clone().lerp(b, t);
const TEC = k => t => { let v = 0; for (const [a, f] of EV.teclas) if (f === k) { const d = t - a + .05; if (d > 0 && d < .16) v = Math.max(v, Math.sin(d / .16 * Math.PI)); } return v; }, dedos = [0, 1, 2, 3].map(TEC), clique = t => EV.cliques.reduce((v, a) => { const d = t - a + .05; return d > 0 && d < .16 ? Math.sin(d / .16 * Math.PI) : v; }, 0);
let SHOTS = [
  { a: 0, b: 4.5, p0: ST.cam.p0, p1: ST.cam.p1, l0: ST.cam.l, l1: ST.cam.l, f: ST.cam.f },
  { a: 4.5, b: 7.5, ...(CE ? { p0: [1.62, 1.42, 1.15], p1: [1.42, 1.38, 1.3], l0: [.05, 1.17, -.24], l1: [.05, 1.17, -.24] } : { p0: [.95, 1.42, 1.75], p1: [.72, 1.38, 1.7], l0: [.0, 1.16, -.22], l1: [-.02, 1.16, -.22] }), f: 22 },
  { a: 7.5, b: 10, ...(CE ? { p0: [.98, 1.7, -.92], p1: [.9, 1.62, -.82], l0: [.1, 1.0, .36], l1: [.09, 1.0, .36], f: 40 } : { p0: [-1.0, 1.66, -1.62], p1: [-.92, 1.58, -1.45], l0: [-.34, 1.0, .2], l1: [-.36, 1.0, .2], f: 32 }) },
  { a: 10, b: 12.01, p0: ST.cam.p0.map((v, i) => v + [.16, .05, -.04][i]), p1: ST.cam.p0, l0: ST.cam.l, l1: ST.cam.l, f: ST.cam.f },
];
SHOTS[1].rosto = true; SHOTS[2].atras = true;
if (SIT.planos) SHOTS = SIT.planos.map(p => ({ a: p.inicio, b: p.fim, p0: p.camera[0], p1: p.camera[1] || p.camera[0], l0: p.alvo[0], l1: p.alvo[1] || p.alvo[0], f: p.lente, rosto: p.rosto, atras: p.atras, raio: p.raio, foco: p.foco, sombra: p.sombra, amostras: p.amostras, up: p }));
SHOTS.forEach((p, i) => { if (Math.abs(p.a - (i ? SHOTS[i - 1].b : 0)) > .001) throw new Error('planos com buraco ou sobreposição no plano ' + (i + 1)); }); if (Math.abs(SHOTS[SHOTS.length - 1].b - DUR) > .02) throw new Error('o último plano precisa terminar em ' + DUR + ' s'); SHOTS[SHOTS.length - 1].b = DUR + .01;
const BEAT = Math.PI * 2 * 2; // 120 bpm
function pose(t, SF, tela = true) {
  t = ((t % DUR) + DUR) % DUR; const nod = ST.sons ? .5 + .5 * Math.sin(t / DUR * Math.PI * 2 * 3) : Math.pow(.5 + .5 * Math.cos(t * BEAT), 2), br = Math.sin(t / DUR * Math.PI * 2 * 4), K = SIT.corpo ? SIT.corpo(t, CTX) : null;
  if (K) { body.visible = !K.oculta; body.position.set(K.pos[0], (K.pos[1] || 0) + (K.alt || 0), K.pos[2]); body.rotation.set(K.tomba || 0, K.giro || 0, 0, 'YXZ'); }
  const lookCam = K ? 0 : OLHAR.reduce((v, [a, b]) => Math.max(v, ease((t - a) / .45) * (1 - ease((t - b) / .4))), 0), t53 = OLHAR.reduce((v, [a]) => t > a + .1 ? a + .1 : v, 1e9);
  // tronco
  const lean = .055, hip = V(0, .52, 0), top = V(0, 1.03 + br * .003, lean + .02), at = (k, z = 0) => mix(hip, top, k).add(V(0, 0, z));
  hips.set([at(-.09), at(-.02), at(.1), at(.2)], [[.12, .11], [.165, .14], [.155, .12], [.137, .1]]); waist.set([at(.14), at(.25), at(.4)], [[.13, .095], [.118, .085], [.12, .085]]);
  torso.set([at(1.03), at(1.01), at(.95), at(.82), at(.64, .006), at(.46, .006), at(.3, .006), at(.27, .004)], [[.05, .05], [.105, .066], [.178, .086], [.184, .11], [.178, .118], [.172, .112, .03], [.172, .112, .04], [.155, .098, .04]]);
  const hb = top.clone().add(V(0, .175 - nod * .007, .035)); neck.set([top.clone().add(V(0, -.03, 0)), mix(top, hb, .35), mix(top, hb, .8)], [.058, .045, .045]);
  head.position.copy(hb); head.rotation.set(lerp(.2 + nod * .07, .1, lookCam), lerp((CE ? 0 : -.3) + Math.sin(t * Math.PI * 2 / 3) * .05, CE ? .74 : .66, lookCam), nod * .035 - lookCam * .08); head.scale.setScalar(OP ? 1.03 : 1.14); if (OP) { head.position.y -= .012; head.position.z += .004; } if (SIT.cabeca) SIT.cabeca(t, head.rotation); if (K && K.cabeca) head.rotation.set(...K.cabeca);
  const JO = OP ? { cab: head.position.clone(), arms: [], legs: [] } : null, CV = [];
  glasses.position.set(0, RL ? .007 : -.008 * lookCam, 0); glasses.rotation.x = .02 + lookCam * .05;
  setTail(Math.sin(t * Math.PI * 2 / 3 - .6) * .02 - lookCam * .05 + .03 * (t > t53 ? Math.sin((t - t53) * 7) * Math.exp(-(t - t53) * 2.2) : 0), nod * .014); if (K && K.rabo) setTail(K.rabo[0], K.rabo[1]);
  // pernas
  legs.forEach(L => { const s = L.s, tap = s > 0 ? nod * .16 : 0, hp = V(s * .085, .53, .02), kn = V(s * (OP ? .118 : .155), .535 + tap * .06, .42), an = V(s * (OP ? .128 : .15), .11, .45 + (s < 0 ? .07 : -.06)); if (s < 0) { kn.z = .43; }
    const PE = K && K.pes ? K.pes[s < 0 ? 0 : 1] : null; if (PE) { const q = V(s * .062, .57, .03), r = ik(q, V(...PE.p), .4, .405, V(s * (K.abre || .04), .0, 1)); hp.copy(q); kn.copy(r.e); an.set(r.w.x, r.w.y + .05, r.w.z - .012); }
    L.l.set([hp, mix(hp, kn, .4), mix(hp, kn, .85), kn.clone().add(V(0, -.035, .035)), mix(kn, an, .3), mix(kn, an, .6), mix(kn, an, .9), mix(kn, an, 1.08)], [[.098, .1], [.1, .1], [.092, .09], [.09, .088], [.092, .094, .02], [.102, .106, .03], [.115, .122, .04], [.118, .126, .05]]);
    if (OP) JO.legs.push({ q: V(s * .062, .57, .03), j: kn.clone().add(V(0, -.004, 0)), t: V(an.x, .06, an.z + .012) });
    L.shoe.position.set(an.x + s * .006, 0, an.z + .035); L.shoe.rotation.set(-tap, s * .16, 0); L.shoe.scale.setScalar(1.12); if (PE) { const a = PE.toe || 0, c = Math.cos(a), n = Math.sin(a), T = V(an.x, an.y - .05, an.z + .012); if (OP) JO.legs[JO.legs.length - 1].t.copy(T); L.shoe.position.set(T.x + s * .006, T.y - .06 * c - .023 * n, T.z + .023 * c - .06 * n); L.shoe.rotation.set(a, s * .08, 0); } });
  if (JO) { JO.livre = !!(K && K.pes); JO.solto = !!K; }
  // braços: esquerda digita, direita no mouse
  body.updateMatrixWorld(); const inv = body.matrixWorld.clone().invert(); const mv = V(Math.sin(t * Math.PI * 2 / 3) * .022, 0, Math.sin(t * Math.PI * 2 / 1.5) * .014);
  const RM = CE ? 0 : 1; mouse.position.set((CE ? -.21 : .14) + mv.x, DT + .006, .125 + mv.z); mouse.rotation.y = -.15;
  const typ = Math.sin(t * Math.PI * 2 * 1.5);
  const tg = [V(-.2 + Math.sin(t * Math.PI * 2 / 2) * .035, DT + .066 + Math.abs(typ) * .004, .045), V(mouse.position.x + .004, DT + .057, mouse.position.z - .05)];
  if (CE) { tg[0] = V(mouse.position.x + .002, DT + .057, mouse.position.z - .05); tg[1] = V(.12 + Math.sin(t * Math.PI * 2 / 2) * .045, DT + .066, .05); }
  const DM = {}; if (SIT.maos) { const q = { direita: tg[0], esquerda: tg[1], apontaDireita: null, apontaEsquerda: null }; SIT.maos(t, q, CTX); tg[0] = q.direita; tg[1] = q.esquerda; DM[0] = q.apontaDireita; DM[1] = q.apontaEsquerda; }
  arms.forEach((A, i) => { const s = A.s, sh = V(s * (OP ? .15 : .165), top.y - (OP ? .042 : .045), top.z - .01), MK = K && K.maos ? K.maos[i] : null, wr = MK ? MK.p.clone() : tg[i].clone().applyMatrix4(inv), r = ik(sh, wr, .245, .235, MK && MK.cotovelo ? MK.cotovelo : V(s * .75, -.7, -.35)), e = r.e, w = r.w;
    A.l.side = V(1, 0, 0); A.l.set([mix(sh, e, .3), mix(sh, e, .5), mix(sh, e, .92), e.clone().lerp(w, .06), mix(e, w, .3), mix(e, w, .75), w], [.03, .042, .037, .036, .038, .028, .024]);
    if (ST.jacket) A.sl.set([V(sh.x * .72, sh.y - .004, sh.z), mix(sh, e, .1), mix(sh, e, .5), mix(sh, e, .95), mix(e, w, .35), mix(e, w, .72), mix(e, w, .74), mix(e, w, .86)], [[.012, .02], [.066, .075], [.076, .076, .06], [.068, .07, .05], [.064, .066, .07], [.056, .056, .05], [.036, .036], [.034, .034]]);
    else A.sl.set([V(sh.x * .72, sh.y - .004, sh.z), mix(sh, e, .1), mix(sh, e, .45), mix(sh, e, .72)], [[.012, .02], [.062, .072], [.072, .074, .03], [.078, .078, .05]]);
    A.hand.position.copy(w); const dw = DM[i] ? DM[i] : CE ? V(-s * .012, i === RM ? -.012 : -.018, .09) : V(i ? -.02 : .05, i ? -.012 : -.018, .09); A.hand.lookAt(body.localToWorld(w.clone()).add(dw)); A.hand.scale.setScalar(1.1); if (MK && MK.q) A.hand.quaternion.copy(MK.q);
    if (OP) { JO.arms.push({ s: sh, e: e.clone(), w: w.clone(), p: mix(e, w, OP.roupa.manga) }); CV.push(MK && MK.curva !== undefined ? [0, 1, 2, 3].map(k => MK.curva + k * .03) : [0, 1, 2, 3].map(k => i === RM ? .2 + (k == 1 ? clique(t) * .22 : 0) : .24 + dedos[k](t) * .42)); }
    A.f.forEach((f, k) => { f.rotation.x = ST.sons ? (i === RM ? .16 + (k == 1 ? clique(t) * .22 : 0) : .14 + dedos[k](t) * .42) : i ? .16 + (k == 1 && Math.sin(t * Math.PI * 2 * 1) > .92 ? .18 : 0) : .22 + Math.max(0, Math.sin(t * Math.PI * 2 * 3 + k * 1.9)) * .38 - .1; });
    if (i !== RM) { rel.position.copy(mix(e, w, .86)).add(V(0, .024, 0)); rel.rotation.set(.1, 0, 0); } });
  if (OP) { rel.position.y -= .003; rel.scale.setScalar(.8); const k = Math.round(t * 30); if (NU.k !== k && body.visible) { NU.k = k; corpoOP(JO, CV); } } rel.visible = !K;
  // brilho do CRT e câmera
  glow.intensity = ST.glow[1] + .05 * Math.sin(t * 37) + .03 * Math.sin(t * 91); if (tela) drawScreen(t);
  const S = SF || SHOTS.find(s => t >= s.a && t < s.b), k = (t - S.a) / (S.b - S.a), L3 = (a, b) => a.map((v, i) => lerp(v, b[i], k)); cam.position.set(...L3(S.p0, S.p1)); cam.fov = S.f; cam.updateProjectionMatrix(); cam.lookAt(...L3(S.l0, S.l1));
  if (front) front.visible = !!S.atras; if (back) back.visible = !S.atras; if (SIT.animar) SIT.animar(t, CTX);
}
const luzR = RL ? new THREE.PointLight('#ffe2cc', 0, 6, 2) : null; if (RL) { luzR.position.set(1.05, 1.72, 1.15); scene.add(luzR); }
const RR = RL ? REAL.renderizador(renderer, scene, cam, W, H, sun, ceuL, LC) : null, AM = +(new URLSearchParams(location.search).get('n') || ST.amostras || 0);
export function render(t) {
  if (RL) { t = ((t % DUR) + DUR) % DUR; const S = SHOTS.find(s => t >= s.a && t < s.b), k = (t - S.a) / (S.b - S.a), at = V(...S.l0.map((v, i) => lerp(v, S.l1[i], k))); if (S.sombra) { const c = sun.shadow.camera, d = ceuL.shadow.camera, q = S.sombra; if (c.right !== q) { for (const e of [c, d]) { e.left = e.bottom = -q; e.right = e.top = q; e.far = 6 + q * 3; e.updateProjectionMatrix(); } } } if (SIT.antes) SIT.antes(t, S.up, CTX);
    luzR.intensity = S.rosto ? 3.4 * (LZ.rosto ?? 1) : 0; drawScreen(t); RR(+(new URLSearchParams(location.search).get('n')) || S.amostras || AM, t, u => pose(Math.min(S.b - 1e-4, Math.max(S.a, u)), S, false), S.raio ?? (S.rosto ? .011 : S.atras ? .006 : .014), S.foco ? V(...S.foco) : S.rosto && !SIT.planos ? at.setZ(-.17) : at); octx.drawImage(canvas, 0, 0); return; }
  pose(t);
  if (post) { renderer.setRenderTarget(post.rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(post.scene, post.cam); } else renderer.render(scene, cam);
  octx.drawImage(canvas, 0, 0); if (ST.facet) facetar();
}
window.__pose = pose; window.__info = () => { const s = {}; scene.traverse(o => { if (o.isMesh) { const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count || 1); const k = g.type + (o.isInstancedMesh ? "I" : ""); s[k] = (s[k] || 0) + n; } }); return s; };
window.__cam = (p, l, f) => { SHOTS.forEach(s => { s.p0 = s.p1 = p; s.l0 = s.l1 = l; s.f = f; }); };
window.__render = t => { render(t); return out.toDataURL('image/png'); };
if (RL && !location.hash.includes('export')) render(1); else if (!location.hash.includes('export')) { const t0 = performance.now(), fps = ST.facet || ST.post === 'pintura' ? 12 : 15; let last = -1; (function loop() { const f = Math.floor((performance.now() - t0) / 1000 * fps); if (f !== last) { last = f; render(f / fps); } requestAnimationFrame(loop); })(); }
window.__ready = true;
