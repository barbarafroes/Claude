// Modo realista: geometria suave, materiais PBR, céu HDR, chão, vegetação e render por acúmulo de amostras.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), G2 = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b));
export const SUN = V(-2.5, 1.55, 1.7).normalize();
const GLSL = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

// luz do céu entra por amostras com sombra: aqui ela perde o brilho especular e o ambiente difuso sem sombra
// só pode rodar no realista: os ShaderChunk valem para a página toda
export function ligarLuzRealista() {
const CK = THREE.ShaderChunk;
CK.lights_physical_pars_fragment = 'float specK = 1.0;\n' + CK.lights_physical_pars_fragment
  .replace('clearcoatSpecularDirect += ccIrradiance', 'clearcoatSpecularDirect += specK * ccIrradiance').replace('sheenSpecularDirect += irradiance', 'sheenSpecularDirect += specK * irradiance').replace('reflectedLight.directSpecular += irradiance', 'reflectedLight.directSpecular += specK * irradiance');
CK.lights_fragment_begin = CK.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tspecK = float( UNROLLED_LOOP_INDEX == 0 );');
CK.lights_fragment_maps = CK.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', 'irradiance += getIBLIrradiance( geometryNormal ) * .12;');
}

// geometrias com mais segmentos
export function fina(g) {
  const p = g.parameters || {}; let r = g;
  if (g.type === 'BoxGeometry') { const m = Math.min(p.width, p.height, p.depth); r = new RoundedBoxGeometry(p.width, p.height, p.depth, 3, Math.min(m * .3, .012)); }
  else if (g.type === 'CylinderGeometry') r = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 40, 1);
  else if (g.type === 'TorusGeometry') r = new THREE.TorusGeometry(p.radius, p.tube, 16, 64, p.arc);
  else if (g.type === 'SphereGeometry' && p.radius < 5) r = new THREE.SphereGeometry(p.radius, 40, 28);
  else if (g.type === 'CircleGeometry' && !g.userData.fixa) r = new THREE.CircleGeometry(p.radius, 48);
  else if (g.type === 'IcosahedronGeometry') r = new THREE.IcosahedronGeometry(p.radius, 4);
  return r;
}
// interpola anéis sem ultrapassar os originais (Hermite monótona)
export function refina(R, K) {
  const n = R.length, get = r => [r.c.x, r.c.y, r.c.z, r.x.x, r.x.y, r.x.z, r.z.x, r.z.y, r.z.z, r.w || 0], A = R.map(get), D = A.slice(1).map((a, i) => a.map((v, k) => v - A[i][k]));
  const T = A.map((_, i) => A[0].map((_, k) => { if (!i) return D[0][k]; if (i === n - 1) return D[n - 2][k]; const a = D[i - 1][k], b = D[i][k]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); })), out = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < K; j++) { const t = j / K, t2 = t * t, t3 = t2 * t; out.push(A[i].map((v, k) => (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * T[i][k] + (3 * t2 - 2 * t3) * A[i + 1][k] + (t3 - t2) * T[i + 1][k])); } out.push(A[n - 1]);
  return out.map((a, i) => ({ c: V(a[0], a[1], a[2]), x: V(a[3], a[4], a[5]), z: V(a[6], a[7], a[8]), w: a[9], i: i / K }));
}
// relevo do rosto
export function esculpe(g, op) {
  const nz = op ? .72 : 1, lb = op ? .8 : 1;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < .02) continue; let d = 0, sx = 0; const a = Math.abs(x);
    const nk = Math.min(1, Math.max(0, (.036 - y) / .058)), below = y < -.024 ? Math.exp(-((y + .024) ** 2) / .00004) : 1; if (y < .045) d += (.004 * nz + .017 * nk * nk * nz) * Math.exp(-(x * x) / (((.0062 + .004 * nk) * (op ? .88 : 1)) ** 2)) * below;
    d += (op ? .0034 : .0055) * G2(a - (op ? .0092 : .0115), y + .026, .005, .005); d -= .002 * G2(a - .006, y + .0325, .003, .002);
    const y0 = y; y -= (op && op.sorriso || 0) * .0022 * Math.min(1.4, (x / .0128) ** 2); d += .0052 * G2(x, y + .0555, .015 * lb, .0042) + .0068 * G2(x, y + .0665, .0135 * lb, .005) - .0045 * G2(x, y + .0608, .017 * lb, .0016) - .0025 * G2(x, y + .078, .018, .005) + .005 * G2(x, y + .1, .018, .012);
    y = y0; if (op && op.sorriso) d += .0016 * op.sorriso * G2(a - .03, y + .036, .013, .01); d -= .0085 * G2(a - .032, y - .019, .017, .0105); d += .003 * G2(a - .03, y - .043, .022, .007); d += .0035 * G2(a - .047, y + .016, .018, .016); d -= op ? 0 : .003 * G2(a - .05, y + .055, .016, .02);
    p.setXYZ(i, x + sx, y, z + d); }
  g.computeVertexNormals();
}
export function olhos(head, pele, mat, op) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#EDE6E0'; g.fillRect(0, 0, 512, 256); const X = 128, Y = 128;
  let q = g.createRadialGradient(X, Y, 6, X, Y, 40); q.addColorStop(0, '#120a06'); q.addColorStop(.35, '#120a06'); q.addColorStop(.4, '#7a4a26'); q.addColorStop(.8, '#4a2a16'); q.addColorStop(.97, '#1a0e08'); q.addColorStop(1, 'rgba(26,14,8,0)'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, 40, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const glob = mat({ map: t, roughness: .08, clearcoat: 1 }), cil = mat({ color: '#0c0908', roughness: .6 });
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .032, .019, op ? .0712 : .0745); if (op) { e.scale.setScalar(op.olho); e.rotation.z = s * .07; } head.add(e); const mk = (geo, m, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; e.add(o); return o; };
    mk(new THREE.SphereGeometry(.0128, 40, 28), glob); mk(new THREE.SphereGeometry(.0137, 40, 20, 0, Math.PI * 2, 0, op ? 1.13 : 1.22), pele, .12); mk(new THREE.SphereGeometry(.0135, 40, 20, 0, Math.PI * 2, 2.02, 1.12), pele, 0);
    const l = mk(new THREE.TorusGeometry(.0133, op ? .0011 : .00075, 8, 40, Math.PI * .9), cil, Math.PI / 2 + .12, 0); l.position.set(0, op ? .0056 : .0046, .0006); l.rotation.z = .16; }
}
// céu, montanhas e nuvens em HDR
function assa(renderer, w, h, fs, un = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, wrapS: THREE.RepeatWrapping });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: un, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${GLSL}${fs}` })); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); return rt.texture;
}
export function ceu(scene, renderer, ent = 0) {
  const tx = assa(renderer, 4096, 2048, `uniform vec3 S;uniform float En;void main(){float A=(u.x-.5)*6.2831853,E=(u.y-.5)*3.14159265;vec3 v=vec3(sin(A)*cos(E),sin(E),cos(A)*cos(E));float y=max(v.y,0.),s=max(dot(v,S),0.),az=atan(v.x,v.z);vec3 c=mix(vec3(.62,.66,.70),vec3(.16,.36,.58),pow(smoothstep(0.,.55,y),.55));c=mix(c,vec3(.05,.15,.33),smoothstep(.3,1.,y));{vec3 w=mix(vec3(1.25,.50,.20),vec3(.80,.36,.42),smoothstep(.02,.2,y));w=mix(w,vec3(.26,.24,.46),smoothstep(.16,.5,y));w=mix(w,vec3(.07,.11,.30),smoothstep(.4,1.,y));w*=.62+.75*pow(s,2.);c=mix(c,w,En);}c+=vec3(1.1,.52,.28)*pow(s,5.)*.5*exp(-y*2.)+vec3(.75,.35,.25)*exp(-y*9.)*(.25+.5*s);
    vec2 q=v.xz/(v.y+.12);float n=fbm(q*vec2(.55,1.5)+3.),n2=fbm(q*vec2(1.6,3.4)+9.);float cl=smoothstep(.5,.82,n*.72+n2*.33)*smoothstep(.02,.18,v.y);c=mix(c,mix(vec3(.55,.60,.70),vec3(1.5,1.02,.80),.35+.65*pow(s*.5+.5,2.)),cl*.62);
    for(int i=0;i<3;i++){float f=float(i);float r=.105-.03*f+.06*(fbm(vec2(az*(3.+f*2.)+f*7.,f))-.5)+.014*(fbm(vec2(az*22.,f+4.))-.5);float k=smoothstep(r+.0012,r-.0012,v.y);float sh=fbm(vec2(az*30.,v.y*60.+f*9.));vec3 mc=mix(vec3(.42,.52,.62),vec3(.20,.29,.38),f/2.)*(.8+.4*sh)+vec3(.22,.10,.05)*smoothstep(.4,.7,sh)*(.4+f*.2);c=mix(c,mix(mc,vec3(.62,.60,.62),.92*exp(-max(v.y,0.)*22.)),k);}
    if(v.y<0.)c=vec3(.56,.52,.50);gl_FragColor=vec4(c,1.);}`, { S: { value: SUN }, En: { value: ent } });
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { S: { value: SUN }, env: { value: 0 }, t: { value: tx } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 S;uniform float env;uniform sampler2D t;void main(){vec3 v=normalize(d);vec3 c=textureLod(t,vec2(atan(v.x,v.z)/6.2831853+.5,asin(v.y)/3.14159265+.5),0.).rgb;c+=env*vec3(22.,14.,8.)*smoothstep(.985,.995,dot(v,S));gl_FragColor=vec4(c,1.);}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), m); dome.frustumCulled = false; dome.renderOrder = -10;
  const es = new THREE.Scene(); es.add(dome); m.uniforms.env.value = 1; scene.environment = new THREE.PMREMGenerator(renderer).fromScene(es, .01, .1, 100).texture; m.uniforms.env.value = 0; scene.add(dome); dome.position.y = 1;
  scene.fog = new THREE.FogExp2(new THREE.Color(.60, .58, .60).lerp(new THREE.Color(.62, .38, .34), ent), .017); return dome;
}
export function chao(scene, renderer) {
  // rgb = cor, a = altura; área de 32 m, repetida ao longe
  const tx = assa(renderer, 4096, 4096, `float alt(vec2 p){return fbm(p*1.3)*.05+fbm(p*7.)*.014+fbm(p*38.)*.0035+smoothstep(.7,1.,vn(p*26.))*.003;}
    void main(){vec2 p=(u-.5)*32.;float ga=fbm(p*.55),gb=fbm(p*6.),gc=vn(p*130.),pd=smoothstep(.75,1.,vn(p*26.));vec3 g=mix(vec3(.31,.25,.20),vec3(.47,.40,.33),smoothstep(.3,.7,ga));g*=.72+.5*gb;g*=.86+.28*gc;g=mix(g,vec3(.30,.32,.33)*(.6+gb),pd*.5);gl_FragColor=vec4(g,alt(p));}`); tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .95 });
  m.onBeforeCompile = s => { s.uniforms.chaoT = { value: tx }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform sampler2D chaoT;')
      .replace('#include <color_fragment>', `vec2 cu=wp.xz/32.+.5;vec4 ct=texture2D(chaoT,cu);vec3 gcol=ct.rgb;float gl=dot(gcol,vec3(.33));
      float rz=dot(wp.xz-vec2(0.,-10.),vec2(.43,.9));float rd=smoothstep(1.25,1.05,abs(rz)+(gl-.3)*.6);gcol=mix(gcol,vec3(.105,.11,.125)*(.5+gl*1.6),rd);gcol=mix(gcol,vec3(.62,.50,.22),rd*smoothstep(.07,.05,abs(rz))*step(.4,fract(wp.x*.35))*.8);diffuseColor.rgb*=gcol;`)
      .replace('#include <normal_fragment_maps>', `float fd=smoothstep(16.,2.,length(vViewPosition)),e=.0078;float h0=ct.a;vec3 wn=normalize(vec3((h0-texture2D(chaoT,cu+vec2(e/32.,0.)).a)/e*.8*fd,1.,(h0-texture2D(chaoT,cu+vec2(0.,e/32.)).a)/e*.8*fd));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`); };
  const g = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), m); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  // pedrinhas
  let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, ico = new THREE.IcosahedronGeometry(1, 3), geo = (ico.deleteAttribute('uv'), ico.deleteAttribute('normal'), mergeVertices(ico, 1e-3)), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = 1 + .22 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 5) + .12 * Math.sin(v.z * 9); p.setXYZ(i, v.x * k, v.y * k * .62, v.z * k); } geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9 }), 520), o = new THREE.Object3D(), c = new THREE.Color(); im.frustumCulled = false; im.castShadow = im.receiveShadow = true;
  for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = .5 + r() * r() * 11, s = .006 + r() ** 5 * .07; o.position.set(Math.cos(a) * d, s * .2, Math.sin(a) * d); o.rotation.set(r(), r() * 6, r()); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, (q => c.setRGB(.30 * q, .265 * q, .24 * q))(.6 + r() * .8)); } scene.add(im);
}
export function moitas(parent, lista) {
  let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, B = 170, geo = new THREE.ConeGeometry(.5, 1, 4, 3); geo.translate(0, .5, 0); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) ** 2 * 6); geo.computeVertexNormals(); }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), lista.length * B), o = new THREE.Object3D(), c = new THREE.Color(); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; let k = 0;
  for (const [x, z, s] of lista) for (let i = 0; i < B; i++) { const a = r() * 6.283, t = r(), h = s * (.7 + r() * 1.3); o.position.set(x + Math.cos(a) * s * .35 * t, 0, z + Math.sin(a) * s * .35 * t); o.rotation.set(0, 0, 0); o.rotateY(-a); o.rotateZ(-(.15 + t * 1.05)); o.scale.set(.011, h, .011); o.updateMatrix(); im.setMatrixAt(k, o.matrix); const q = r(); im.setColorAt(k++, c.setRGB(.17 + q * .24, .24 + q * .2, .15 + q * .1)); }
  parent.add(im);
}
export function teclas(kb, mat, rosa) {
  const cor = [mat({ color: '#D9D3C2', roughness: .5 }), mat({ color: '#9A9280', roughness: .5 }), mat({ color: rosa, roughness: .4 })], g = new RoundedBoxGeometry(.0195, .009, .0195, 3, .0028);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 15; x++) { if (y === 4 && x > 4 && x < 10) continue; const o = new THREE.Mesh(g, cor[!x && !y ? 2 : (x === 0 || x > 12) ? 1 : 0]); o.position.set(.161 - x * .023, .0285, .049 - y * .0245); o.rotation.x = .04 * (y - 2); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; kb.add(o); }
  const b = new THREE.Mesh(new RoundedBoxGeometry(.111, .009, .0195, 3, .0028), cor[0]); b.position.set(0, .0285, -.049); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; kb.add(b);
}
// luminária de rua com feixe visível na poeira
export function feixe(parent, topo, alvo, cor) {
  const L = topo.distanceTo(alvo), g = new THREE.ConeGeometry(L * .34, L, 64, 1, true); g.translate(0, -L / 2, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(cor) }, L: { value: L } }, vertexShader: 'varying float h;varying vec3 n,v;void main(){h=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float L;varying float h;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.4);gl_FragColor=vec4(c*f*pow(1.-h/L,1.6)*.16,1.);}' });
  const o = new THREE.Mesh(g, m); o.position.copy(topo); o.quaternion.setFromUnitVectors(V(0, -1, 0), alvo.clone().sub(topo).normalize()); o.frustumCulled = false; parent.add(o);
}
// render: média de N amostras (sombra suave, céu com oclusão, foco e motion blur) + bloom + revelação
export function renderizador(renderer, scene, cam, W, H, sun, dome, LC = {}) {
  const tinta = new THREE.Color();
  const opt = (w, h, type) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false }), um = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 }), ac = opt(W, H, THREE.FloatType), b1 = opt(W / 4, H / 4, THREE.HalfFloatType), b2 = opt(W / 4, H / 4, THREE.HalfFloatType), c1 = opt(W / 16, H / 16, THREE.HalfFloatType), c2 = opt(W / 16, H / 16, THREE.HalfFloatType);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const soma = mk('varying vec2 u;uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(isnan(texture2D(t,u).r)?0.:3.5))*k,1.);}', { t: { value: um.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const claro = mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,u+vec2(float(i),float(j))*p).rgb;c/=9.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.2,l),1.);}', { t: { value: ac.texture }, p: { value: new THREE.Vector2(1.4 / W, 1.4 / H) } });
  const blur = mk('varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/18.);c+=texture2D(t,u+d*float(i)).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
  const fim = mk(`varying vec2 u;uniform sampler2D t,a,b;uniform float s;float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+s)*43758.5);}
    vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
    void main(){vec2 q=u-.5;float v=dot(q,q);vec3 c=vec3(texture2D(t,u+q*v*.004).r,texture2D(t,u).g,texture2D(t,u-q*v*.004).b);c+=texture2D(a,u).rgb*.22+texture2D(b,u).rgb*.3;c*=1.02*(1.-v*.55);c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c+=mix(vec3(-.012,.004,.022),vec3(.012,.004,-.012),smoothstep(.1,.8,l));c=mix(vec3(l),c,1.08);c+=(r(gl_FragCoord.xy)-.5)*.018;gl_FragColor=vec4(c,1.);}`, { t: { value: ac.texture }, a: { value: b1.texture }, b: { value: c1.texture }, s: { value: 0 } });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), soma), qs = new THREE.Scene(), qc = new THREE.Camera(); q.frustumCulled = false; qs.add(q); const passe = (m, alvo) => { q.material = m; renderer.setRenderTarget(alvo); renderer.render(qs, qc); };
  const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, C = new THREE.Color();
  return (N, t, pose, raio, foco) => {
    tinta.set(LC.cor || '#fff'); const forca = LC.forca ?? 1; renderer.autoClear = false; renderer.setRenderTarget(ac); renderer.setClearColor(0, 1); renderer.clear(); const up = V(0, 1, 0);
    for (let i = 0; i < N; i++) {
      pose(t + ((i + .5) / N - .5) / 30); const F = foco, dir = F.clone().sub(cam.position).normalize(), rt = V().crossVectors(dir, up).normalize(), uv = V().crossVectors(rt, dir), a = i * 2.39996, r = Math.sqrt((i + .5) / N);
      cam.position.addScaledVector(rt, Math.cos(a) * r * raio).addScaledVector(uv, Math.sin(a) * r * raio); cam.lookAt(F); cam.setViewOffset(W, H, hal(i + 1, 2) - .5, hal(i + 1, 3) - .5, W, H);
      const b = i * 2.39996 + 1.3, k = Math.sqrt((((i * 7) % N) + .5) / N) * .035, e = V(0, 1, 0).cross(SUN).normalize(), f = V().crossVectors(SUN, e); sun.position.copy(SUN).addScaledVector(e, Math.cos(b) * k).addScaledVector(f, Math.sin(b) * k).multiplyScalar(6).add(sun.target.position);
      const y = (hal(i + 1, 2) * .97 + .03), h = Math.sqrt(1 - y * y), az = hal(i + 1, 3) * Math.PI * 2 + .4, D = V(Math.cos(az) * h, y, Math.sin(az) * h), s = Math.max(0, D.dot(SUN)); dome.position.copy(D).multiplyScalar(6).add(dome.target.position); C.setRGB(.30 + .32 * (1 - y) + .5 * s ** 3, .42 + .18 * (1 - y) + .24 * s ** 3, .62 + .03 * (1 - y) + .1 * s ** 3); dome.color.copy(C).multiply(tinta); dome.intensity = Math.PI * 2 * .62 * forca;
      renderer.setRenderTarget(um); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, cam); soma.uniforms.k.value = 1 / N; passe(soma, ac);
    }
    cam.clearViewOffset(); const bl = (src, dst, x, y) => { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(x, y); passe(blur, dst); };
    passe(claro, b1); bl(b1, b2, 4 / W, 0); bl(b2, b1, 0, 4 / H); bl(b1, c2, 16 / W, 0); bl(c2, c1, 0, 16 / H); fim.uniforms.s.value = (t * 7.3) % 6; passe(fim, null);
  };
}
