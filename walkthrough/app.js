// app.js: draws the house, handles walking, the cutaway view, the plan map and the tour.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { buildHouse, MATS } from './house.js';
import { unwrap } from './kit.js';
import { makeTextures } from './textures.js';
import { STYLES, paints, readLink } from './styles.js';
import { LAMP, tint, rendering, controls } from './light.js';
import { W, DEPTH, H1, FRONT, REAR, CEIL0, CEIL1, WALLS, DOORS, ROOMS, TOUR } from './plan.js';

const $ = id => document.getElementById(id), view = $('view'), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const EYE = 1.58, RAD = 0.19, CUT = 1.35, FILL = 0.16;

// ------------------------------------------------------------------ state
const S = { mode: 'walk', floor: 0, flip: false, eve: false, mix: 0, x: 4.75, y: -0.15, z: 18.3, yaw: 0.12, pitch: 0.02, eye: -0.15, goal: null, tour: null, room: null, fly: null, exp: 1, vx: 0, vz: 0 };
const O = { th: 0.7, ph: 0.72, r: 26, t: new THREE.Vector3(), goalR: 26 };
const keys = new Set(), pad = { x: 0, y: 0 };
const mx = x => (S.flip ? W - x : x), myaw = a => (S.flip ? -a : a);

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.75 : 2));
renderer.toneMapping = THREE.NeutralToneMapping; renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.05, 220); cam.rotation.order = 'YXZ';

const sun = new THREE.DirectionalLight('#ffffff', 1); sun.color.setRGB(1, 0.865, 0.673); const SUN_I = 5.2, SUN = new THREE.Vector3(0.42, 0.56, 0.78).normalize();
sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 1, far: 70 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2; scene.add(sun, sun.target);

const U = { eveMap: { value: null }, mix: { value: 0 }, fill: { value: FILL }, log: { value: new THREE.Vector2(1, 0) }, soft: { value: 0 }, glow: { value: 0.3 }, flat: { value: 0 }, out: { value: 1 }, lamp: { value: new THREE.Vector3(1, 1, 1) }, cri: { value: new THREE.Matrix3() } }; const ONE = { value: 1 };

// sky
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { mixE: U.mix, gain: U.out, sun: { value: SUN.clone() }, plain: { value: 0 }, bg: { value: new THREE.Color('#c3cfca') } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 d; uniform float mixE, plain, gain; uniform vec3 sun, bg;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  void main(){ vec3 v = normalize(d); float t = max(v.y, 0.); vec3 c = mix(vec3(.5,.74,1.12), vec3(1.25,1.3,1.32), pow(1.-t, 3.));
    vec2 q = v.xz / (t + .18) * 1.6; float f = 0., a = .5; for(int i = 0; i < 5; i++){ f += a*n(q); q = q*2.1 + 3.7; a *= .5; } float cl = smoothstep(.48, .78, f) * smoothstep(.02, .25, t); c = mix(c, vec3(1.5,1.48,1.44), cl*.75); c += vec3(1.6,1.3,.9) * pow(max(dot(v, sun), 0.), 90.);
    vec3 e = mix(vec3(.035,.05,.095), vec3(.13,.125,.155), pow(1.-t, 4.)); e = mix(e, vec3(.09,.08,.12), cl*.4); e += step(.9985, h(floor(v.xz / (t+.2) * 160.))) * .35 * smoothstep(.15, .5, t);
    gl_FragColor = vec4(mix(mix(c, e, mixE) * gain, bg, plain), 1.);
    if (plain < .99) { #include <tonemapping_fragment>
    }
    #include <colorspace_fragment>
  }`.replace('{ #include', '{\n#include') });
const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

// ------------------------------------------------------------------ materials
let TEX, dayTex; const matCache = new Map(), clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 99), new THREE.Plane(new THREE.Vector3(0, -1, 0), 99)];
const zones = { f0: { env: null, occ: { value: 1 } }, f1: { env: null, occ: { value: 1 } }, out: { env: null, occ: { value: 1 } } };
function material(name, zone, clipF) {
  const key = name + zone + (clipF ?? ''); if (matCache.has(key)) return matCache.get(key);
  const d = MATS[name], t = TEX[name], m = new THREE.MeshStandardMaterial({ roughness: d.rough, metalness: d.metal || 0, vertexColors: true, side: d.two || name === 'glass' || name === 'pane' ? THREE.DoubleSide : THREE.FrontSide, lightMap: dayTex, dithering: true });
  if (t) { m.map = t.map; if (t.bump) { m.bumpMap = t.bump; m.bumpScale = t.bumpScale; } }
  if (d.clear !== undefined) { m.transparent = true; m.opacity = d.clear; m.depthWrite = name === 'sheer'; }
  if (clipF !== undefined) m.clippingPlanes = [clip[clipF]];
  m.shadowSide = THREE.FrontSide; m.userData = { zone, name };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uEveMap: U.eveMap, uMix: U.mix, uFill: U.fill, uLog: U.log, uSoft: U.soft, uGlow: U.glow, uFlat: U.flat, uLamp: U.lamp, uCri: U.cri, uOcc: zones[zone].occ, uOut: zone === 'out' ? U.out : ONE });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uEveMap; uniform float uMix, uFill, uSoft, uGlow, uOcc, uFlat, uOut; uniform vec2 uLog; uniform vec3 uLamp; uniform mat3 uCri;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.diffuseColor = mix(material.diffuseColor, max(uCri * material.diffuseColor, vec3(0.)), uMix);').replace('#include <opaque_fragment>', 'outgoingLight *= uOut;\n#include <opaque_fragment>')
      .replace('#include <lights_fragment_maps>', `
        vec3 eD = exp2(texture2D(lightMap, vLightMapUv).rgb * uLog.x + uLog.y), eN = exp2(texture2D(uEveMap, vLightMapUv).rgb * uLog.x + uLog.y) * uLamp;
        vec3 lmE = mix(mix(eD + mix(vec3(dot(eN, vec3(.3, .55, .15))), eN, .35) * uFill, eN, uMix), vec3(.4), uFlat); lmE /= 1. + uSoft * lmE;
        irradiance += lmE;
        #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * clamp(dot(lmE, vec3(.3, .6, .1)) * uOcc, .04, 1.6);
        #endif`);
    if (name === 'velvet') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6) * lmGlow * .3;\n#include <opaque_fragment>').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>').replace('irradiance += lmE;', 'irradiance += lmE; lmGlow = lmE;').replace('void main() {', 'vec3 lmGlow = vec3(0.);\nvoid main() {');
    if (name === 'glow') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * uLamp * uGlow * mix(1., .34, 1. - min(vColor.r, min(vColor.g, vColor.b)) / max(max(vColor.r, max(vColor.g, vColor.b)), .001));');
    if (name === 'screen') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (.03 + uGlow * .5);');
  };
  m.customProgramCacheKey = () => (['glow', 'velvet', 'screen'].includes(name) ? name : 'lm'); matCache.set(key, m); return m;
}

// ------------------------------------------------------------------ build and merge
let H, look = 'nordic', picks = {}, coat = {}; const built = {}, lit = {}; let house = new THREE.Group(), layers = {}, dyn = {}, mirrors = [], solids = [], meta;
scene.add(house);
function build() {
  house.traverse(o => { if (o.geometry) o.geometry.dispose(); }); house.clear(); layers = {}; dyn = {}; mirrors = [];
  H = built[look] ||= buildHouse(THREE, STYLES[look]); const UW = (H.uw = H.uw || unwrap(THREE, H.prims, meta.size, meta.density)); U.flat.value = UW.hash === meta.hash ? 0 : 1; if (U.flat.value) console.warn('The baked light does not match house.js; using flat light until it is baked again.');
  const bins = new Map(), c = new THREE.Color(), sgn = S.flip ? -1 : 1, off = S.flip ? W : 0;
  for (const C of UW.charts) { const P = C.prim, k = [P.layer, P.f, P.mir !== undefined ? 'mirror' + P.mir : P.mat, P.dyn || ''].join('|'); let b = bins.get(k); if (!b) bins.set(k, (b = { P, list: [], nv: 0, ni: 0 })); b.list.push(C); b.nv += C.pos.length / 3; b.ni += C.tris.length; }
  for (const [k, b] of bins) {
    const { P } = b, pos = new Float32Array(b.nv * 3), nor = new Float32Array(b.nv * 3), uv = new Float32Array(b.nv * 2), uv1 = new Float32Array(b.nv * 2), col = new Float32Array(b.nv * 3), idx = b.nv > 65535 ? new Uint32Array(b.ni) : new Uint16Array(b.ni);
    const coats = [], pv = P.dyn ? (H.doors.find(d => d.dyn === P.dyn) || H.fans.find(d => d.dyn === P.dyn)).pivot : [0, 0, 0], piv = P.dyn ? [off + sgn * pv[0], pv[1], pv[2]] : [0, 0, 0]; let v = 0, i = 0;
    for (const C of b.list) {
      const n = C.pos.length / 3, face = C.prim.ft?.[C.k] || C.prim; c.set(coat[face.role] || face.tint); if (face.role) coats.push([face.role, v, n, face.tint]);
      for (let j = 0; j < n; j++) { const o = (v + j) * 3; pos[o] = off + sgn * C.pos[j * 3] - piv[0]; pos[o + 1] = C.pos[j * 3 + 1] - piv[1]; pos[o + 2] = C.pos[j * 3 + 2] - piv[2]; nor[o] = sgn * C.nor[j * 3]; nor[o + 1] = C.nor[j * 3 + 1]; nor[o + 2] = C.nor[j * 3 + 2]; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; uv1[(v + j) * 2] = (C.x + C.st[j * 2]) / meta.size; uv1[(v + j) * 2 + 1] = (C.y + C.st[j * 2 + 1]) / meta.size; }
      uv.set(C.uv, v * 2); const T = C.tris; for (let t = 0; t < T.length; t += 3) { idx[i++] = v + T[t]; idx[i++] = v + T[t + (S.flip ? 2 : 1)]; idx[i++] = v + T[t + (S.flip ? 1 : 2)]; } v += n;
    }
    const g = new THREE.BufferGeometry(); g.userData.coats = coats; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const zone = ['ext', 'street', 'roof'].includes(P.layer) ? 'out' : 'f' + P.f, m = new THREE.Mesh(g, material(P.mat, zone, P.layer === 'shell' || P.layer === 'tall' ? P.f : undefined));
    m.position.set(...piv); m.castShadow = !(MATS[P.mat].clear !== undefined || P.mat === 'glow' || (P.dyn || '').startsWith('fan')); m.receiveShadow = true;
    if (P.mat === 'glass' || P.mat === 'pane') m.renderOrder = 3; if (P.mat === 'sheer') m.renderOrder = 2;
    const lk = P.layer + P.f; (layers[lk] ||= new THREE.Group()).add(m); if (P.dyn) (dyn[P.dyn] ||= []).push(m); if (P.mir !== undefined) mirrors.push(new Mirror(m, H.mirrors[P.mir]));
  }
  // dark tops where the cutaway slices the walls
  for (const f of [0, 1]) { const y = f * H1 + CUT, pos = [], col = [], c3 = new THREE.Color(); for (const q of H.caps) if (q.f === f && q.y0 < y - 0.01 && q.y1 > y + 0.01) { const a = mx(q.r[0]), b = mx(q.r[1]), x0 = Math.min(a, b), x1 = Math.max(a, b), [, , z0, z1] = q.r; pos.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1); c3.set(q.tint || '#23402f'); for (let i = 0; i < 6; i++) col.push(c3.r, c3.g, c3.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); (layers['cap' + f] = new THREE.Group()).add(new THREE.Mesh(g, capMat)); }
  Object.values(layers).forEach(g => house.add(g));
  solids = H.solids.map(s => { const b = s.b.slice(); if (S.flip) { b[0] = W - s.b[3]; b[3] = W - s.b[0]; } return { ...s, b }; });
  doors = H.doors.map((d, i) => ({ ...d, k: 0, meshes: dyn[d.dyn], mid: [mx(d.mid[0]), d.mid[1], d.mid[2]], swing: S.flip ? -d.swing : d.swing }));
  sun.position.set(3 + (S.flip ? -1 : 1) * SUN.x * 34, SUN.y * 34, 9 + SUN.z * 34); sun.target.position.set(3, 1.5, 9.5); skyMat.uniforms.sun.value.set((S.flip ? -1 : 1) * SUN.x, SUN.y, SUN.z); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true; showLayers(); drawPlan();
}
// repaint named colours in place, without rebuilding anything
function repaint(next) {
  const was = coat; coat = next; const c = new THREE.Color();
  house.traverse(o => { const g = o.geometry, L = g?.userData.coats; if (!L) return; const A = g.attributes.color; for (const [r, v, n, base] of L) { if (was[r] === coat[r]) continue; c.set(coat[r] || base); for (let j = v; j < v + n; j++) A.setXYZ(j, c.r, c.g, c.b); A.needsUpdate = true; } });
}
const capMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); let doors = [];

function showLayers() {
  const cut = S.mode === 'cut', f = S.floor, vis = (k, v) => { if (layers[k]) layers[k].visible = v; };
  for (const k in layers) layers[k].visible = true; vis('cap0', cut && f === 0); vis('cap1', cut && f === 1);
  clip[0].constant = cut && f === 0 ? CUT : 99; clip[1].constant = cut && f === 1 ? H1 + CUT : 99;
  if (cut) { vis('street0', false); vis('roof1', false); vis('ceil1', false); vis('high1', false); if (!f) { for (const k of ['shell1', 'tall1', 'floor1', 'furn1', 'ceil0', 'high0']) vis(k, false); } }
}

function applyCut(k) { skyMat.uniforms.plain.value = k; U.soft.value = 2.6 * k; U.fill.value = lerp(FILL, 0.8, k); }

// ------------------------------------------------------------------ bathroom mirrors
class Mirror {
  constructor(mesh, d) { Object.assign(this, { mesh, d, std: mesh.material, cam: new THREE.PerspectiveCamera(), mat4: new THREE.Matrix4() }); this.p = new THREE.Vector3(mx(d.p[0]), d.p[1], d.p[2]); this.n = new THREE.Vector3((S.flip ? -1 : 1) * d.n[0], d.n[1], d.n[2]); }
  live() { return S.mode === 'walk' && !S.fly && Math.abs(cam.position.y - this.p.y) < 1.6 && cam.position.distanceTo(this.p) < 3.4 && this.n.dot(cam.position.clone().sub(this.p)) > 0.02; }
  render() {
    if (!Mirror.rt) { Mirror.rt = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, samples: 4 }); Mirror.mat = new THREE.ShaderMaterial({ uniforms: { t: { value: Mirror.rt.texture }, m: { value: new THREE.Matrix4() } }, vertexShader: 'uniform mat4 m; varying vec4 q; void main(){ q = m * modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; varying vec4 q; void main(){ gl_FragColor = vec4(texture2DProj(t, q).rgb * vec3(.93, .95, .94), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); }
    const v = this.cam, refl = (a, isDir) => { const k = 2 * (isDir ? a.dot(this.n) : a.clone().sub(this.p).dot(this.n)); return a.clone().addScaledVector(this.n, -k); };
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); v.position.copy(refl(cam.position)); v.up.copy(refl(up, true)); v.lookAt(v.position.clone().add(refl(dir, true))); v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    Mirror.mat.uniforms.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(this.n, this.p).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - 0.003; e[14] = cp.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    this.mesh.visible = false; renderer.setRenderTarget(Mirror.rt); renderer.render(scene, v); renderer.setRenderTarget(null); this.mesh.visible = true; this.mesh.material = Mirror.mat;
  }
}

// ------------------------------------------------------------------ reflections: capture each floor once per light setting
function captureEnv() {
  const keep = { mode: S.mode, tm: renderer.toneMapping }; S.mode = 'walk'; showLayers(); applyCut(0); const uo = U.out.value; U.out.value = 1; renderer.toneMapping = THREE.NoToneMapping;
  const pm = new THREE.PMREMGenerator(renderer), rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.1, 150, rt);
  for (const m of matCache.values()) m.envMapIntensity = 0;
  const spots = { f0: look === 'loft' ? [mx(3.75), 1.6, 12.1, 'living'] : [mx(2.4), 1.7, 9.3, 'living'], f1: [mx(2.7), H1 + 1.7, 11.2, 'master'], out: [mx(5.0), 1.6, 20.6, 'porch'] };
  for (const z in spots) { const [x, y, zz, r] = spots[z]; cc.position.set(x, y, zz); cc.update(renderer, scene); zones[z].env?.dispose(); zones[z].env = pm.fromCubemap(rt.texture); const e = meta.rooms[r]; zones[z].occ.value = z === 'out' ? 3 : 0.9 / (S.eve ? e.eve : e.day + FILL * e.eve); }
  for (const m of matCache.values()) { m.envMap = zones[m.userData.zone].env.texture; m.envMapIntensity = 1; m.needsUpdate = true; }
  rt.dispose(); pm.dispose(); renderer.toneMapping = keep.tm; S.mode = keep.mode; showLayers(); applyCut(ease(S.ck || 0)); U.out.value = uo;
}

// ------------------------------------------------------------------ walking
const hits = (x, y, z) => solids.filter(s => { const b = s.b; if (x + RAD <= b[0] || x - RAD >= b[3] || z + RAD <= b[2] || z - RAD >= b[5]) return false; if (s.deck && b[4] <= y + 0.4) return false; return b[4] > y + 0.12 && b[1] < y + 1.62; });
function ground(x, z, y) { let g = -9; for (const s of solids) if (s.deck) { const b = s.b; if (x > b[0] - 0.05 && x < b[3] + 0.05 && z > b[2] - 0.05 && z < b[5] + 0.05 && b[4] <= y + 0.4 && b[4] > g) g = b[4]; } return g; }
function step(dx, dz, dt) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06)); let moved = 0;
  for (let i = 0; i < n; i++) { for (const [ax, az] of [[dx / n, 0], [0, dz / n]]) { const x = S.x + ax, z = S.z + az, was = hits(S.x, S.y, S.z), now = hits(x, S.y, z); if (now.some(h => !was.includes(h))) continue; const g = ground(x, z, S.y); if (g < S.y - 0.75) continue; S.x = x; S.z = z; moved += Math.abs(ax) + Math.abs(az); if (g >= S.y - 0.001 || g > -5) S.y = g; } }
  return moved;
}
function place(x, z, yaw, pitch, f) { for (const d of doors) d.hold = 0; S.px = x; S.pz = z; S.x = x; S.z = z; S.y = ground(x, z, f ? H1 + 0.2 : 0.2); S.eye = S.y; S.yaw = yaw; S.pitch = pitch; S.goal = null; S.vx = S.vz = 0; }
const roomAt = (x, z, y) => { const u = mx(x), f = y > 2.0 ? 1 : 0; if (y > 0.1 && y < 2.9) return ROOMS.find(r => r.id === 'stair'); if (f && u > 4.0 && z > 6.1 && z < 7.3) return ROOMS.find(r => r.id === 'stair'); const area = r => (r.r[2] - r.r[0]) * (r.r[3] - r.r[1]), pool = ROOMS.filter(r => r.f === f).sort((a, b) => area(a) - area(b)), ins = r => [r.r, r.more].some(q => q && u >= q[0] - 0.08 && u <= q[2] + 0.08 && z >= q[1] - 0.08 && z <= q[3] + 0.08); return pool.find(r => ins(r) && r.id !== 'stair') || pool.find(ins) || (z < 1.5 && !f ? ROOMS.find(r => r.id === 'yard') : null) || S.room; };

function goRoom(id) {
  const r = ROOMS.find(q => q.id === id), [x, z, a, p] = r.v; endTour(); hideHint(); if (matchMedia('(max-width: 640px)').matches) setPlan(false);
  if (S.mode === 'cut') { place(mx(x), z, myaw(a), p, r.f); return enterWalk(); }
  const go = () => { place(mx(x), z, myaw(a), p, r.f); S.expSnap = 1; }; if (calm) return go(); view.style.transition = 'opacity .18s'; view.style.opacity = 0; setTimeout(() => { go(); view.style.opacity = 1; }, 190);
}

// a ray against the walkable boxes: tells us where a click on the floor should lead
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(px, py) {
  const r = view.getBoundingClientRect(); ndc.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; let best = null, bt = 60;
  for (const s of solids) { const b = s.b; let t0 = 0, t1 = bt, ax = -1, sg = 0; const O3 = [o.x, o.y, o.z], D3 = [d.x, d.y, d.z]; let ok = true; for (let i = 0; i < 3 && ok; i++) { if (Math.abs(D3[i]) < 1e-9) { if (O3[i] < b[i] || O3[i] > b[i + 3]) ok = false; continue; } let a = (b[i] - O3[i]) / D3[i], c = (b[i + 3] - O3[i]) / D3[i]; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; ax = i; sg = -Math.sign(D3[i]); } t1 = Math.min(t1, c); if (t0 > t1) ok = false; } if (ok && t0 > 0.05 && t0 < bt) { bt = t0; best = { s, ax, sg }; } }
  if (!best) return null; const p = o.clone().addScaledVector(d, bt); return { p, floor: !!best.s.deck && best.ax === 1 && best.sg > 0, n: [best.ax === 0 ? best.sg : 0, best.ax === 2 ? best.sg : 0] };
}
const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.185, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);

// ------------------------------------------------------------------ input
const ptrs = new Map(); let downAt = null, pinch = 0;
view.addEventListener('pointerdown', e => { view.focus({ preventScroll: true }); view.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 } : null; view.classList.add('drag'); });
view.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && S.mode === 'walk' && !S.tour) { const h = pick(e.clientX, e.clientY); ring.visible = !!h?.floor; if (h) ring.position.set(h.p.x, h.p.y + 0.012, h.p.z); } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (downAt) downAt.far += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 2 && S.mode === 'cut') { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) O.goalR = clamp((O.goalR * pinch) / d, 7, 60); pinch = d; return; }
  if (S.mode === 'cut') { O.th -= dx * 0.006; O.ph = clamp(O.ph - dy * 0.005, 0.08, 1.35); } else { const k = (cam.fov / 62) * (touch ? 0.0052 : 0.0036); S.yaw += dx * k; S.pitch = clamp(S.pitch + dy * k, -1.35, 1.35); if (S.tour) endTour(); S.turn = null; ring.visible = false; }
});
const up = e => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) view.classList.remove('drag'); if (downAt && e.type === 'pointerup' && downAt.far < 9 && performance.now() - downAt.t < 450 && S.mode === 'walk' && !S.fly) { if (S.tour) endTour(); const h = pick(e.clientX, e.clientY); if (h) { S.goal = { x: h.p.x + (h.floor ? 0 : h.n[0] * 0.5), z: h.p.z + (h.floor ? 0 : h.n[1] * 0.5), stuck: 0 }; hideHint(); } } downAt = null; };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', () => (ring.visible = false));
view.addEventListener('wheel', e => { if (S.mode !== 'cut') return; e.preventDefault(); O.goalR = clamp(O.goalR * Math.exp(e.deltaY * 0.0011), 7, 60); }, { passive: false });
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'];
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape') { endTour(); return; } if (!MOVE.includes(e.code)) return; if (e.code.startsWith('Arrow')) e.preventDefault(); keys.add(e.code); if (S.tour) endTour(); S.goal = null; hideHint(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const P = $('pad'), knob = P.firstElementChild; P.addEventListener('pointerdown', e => { P.setPointerCapture(e.pointerId); padMove(e); }); P.addEventListener('pointermove', e => P.hasPointerCapture(e.pointerId) && padMove(e)); for (const t of ['pointerup', 'pointercancel']) P.addEventListener(t, () => { pad.x = pad.y = 0; knob.style.transform = ''; });
function padMove(e) { const r = P.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 42, y = (e.clientY - r.top - r.height / 2) / 42; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pad.x = x; pad.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; if (S.tour) endTour(); S.goal = null; hideHint(); }

// ------------------------------------------------------------------ plan map
const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; }; const LABEL = { porch: ['Car porch'], living: ['Living'], entry: ['Entrance'], dining: ['Dining'], stair: ['Stairs'], kitchen: ['Kitchen'], yard: ['Yard'], bath4: ['Bath 4'], bed4: ['Bedroom 4'], family: ['Family area'], master: ['Master', 'bedroom'], mbath: ['Master', 'bath'], bed2: ['Bedroom 2'], bath2: ['Bath 2'], bed3: ['Bedroom 3'], bath3: ['Bath 3'] };
let marks = [];
function drawPlan() {
  const box = $('floors'); box.replaceChildren(); marks = [];
  for (const f of [0, 1]) {
    const fig = document.createElement('figure'); fig.id = 'fig' + f; const cap = document.createElement('figcaption'); cap.textContent = f ? 'First floor' : 'Ground floor'; const svg = el('svg', { viewBox: `-0.15 ${REAR} 6.4 ${(f ? 13.7 : FRONT) - REAR}`, role: 'group', 'aria-label': cap.textContent + ' plan' });
    const R = (x0, z0, x1, z1, c, p) => el('rect', { x: Math.min(mx(x0), mx(x1)), y: z0, width: Math.abs(x1 - x0), height: z1 - z0, class: c }, p);
    for (const r of ROOMS.filter(r => r.f === f)) { const g = el('g', { 'data-room': r.id, tabindex: 0, role: 'button', 'aria-label': 'Go to ' + r.name.toLowerCase() }, svg); R(...r.r, 'r', g); if (r.more) R(...r.more, 'r', g); g.addEventListener('click', () => goRoom(r.id)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goRoom(r.id); } }); }
    for (const s of H.solids) if (!s.wall && !s.deck && !s.rail && s.f === f && s.b[5] < 13.3 && s.b[2] > 0.1 && s.b[4] - s.b[1] > 0.15 && s.b[3] - s.b[0] > 0.08 && s.b[5] - s.b[2] > 0.08) R(s.b[0], s.b[2], s.b[3], s.b[5], 'fu', svg);
    if (f === 0) for (const s of H.solids) if (s.deck && s.b[4] > 0.1 && s.b[4] < 1.6) R(s.b[0], s.b[2], s.b[3], s.b[5], 'fu', svg);
    if (f === 1) for (const s of H.solids) if (s.deck && s.b[4] > 1.6 && s.b[4] < 3.2) R(s.b[0], s.b[2], s.b[3], s.b[5], 'fu', svg);
    for (const w of H.walls) if (w.f === f && w.y0 < 1.0 && w.y1 > 1.0) R(w.r[0], w.r[2], w.r[1], w.r[3], 'w', svg);
    for (const w of WALLS) if (w.f === f) for (const [a, b, lo] of w.o || []) if (lo > 0 || b - a > 1.5) { const [x0, x1, z0, z1] = w.r; x1 - x0 > z1 - z0 ? (R(a, z0, b, z0 + 0.03, 'gl', svg), R(a, z1 - 0.03, b, z1, 'gl', svg)) : (R(x0, a, x0 + 0.03, b, 'gl', svg), R(x1 - 0.03, a, x1, b, 'gl', svg)); }
    for (const d of DOORS) if (d.f === f) { const [hx, hz] = d.at, a = [mx(hx + d.c[0] * d.w), hz + d.c[1] * d.w], b = [mx(hx + d.o[0] * d.w), hz + d.o[1] * d.w], cr = (a[0] - mx(hx)) * (b[1] - hz) - (a[1] - hz) * (b[0] - mx(hx)); el('path', { d: `M${a}A${d.w} ${d.w} 0 0 ${cr > 0 ? 1 : 0} ${b}L${mx(hx)} ${hz}`, class: 'fu' }, svg); }
    if (!f) { const c = H.solids.find(s => s.b[5] > 18 && s.b[4] - s.b[1] > 1.3 && s.b[3] - s.b[0] > 1.5 && s.b[3] < 4 && !s.wall && !s.deck); if (c) R(c.b[0], c.b[2], c.b[3], c.b[5], 'fu', svg); }
    for (const r of ROOMS.filter(r => r.f === f)) { const [x0, z0, x1, z1] = r.r, L = LABEL[r.id]; L.forEach((t, i) => (el('text', { x: mx((x0 + x1) / 2), y: (z0 + z1) / 2 + 0.14 + (i - (L.length - 1) / 2) * 0.46 }, svg).textContent = t)); }
    const m = el('g', {}, svg); el('path', { d: 'M0 0L-.75 -1.5A1.7 1.7 0 0 1 .75 -1.5Z', class: 'cone' }, m); el('circle', { r: 0.24, class: 'me' }, m); m.style.pointerEvents = 'none'; marks.push(m); fig.append(cap, svg); box.append(fig);
  }
  S.room = null;
}
const fmt = n => n.toFixed(1), ft = n => Math.round(n / 0.3048);
function showRoom(r) {
  if (!r || (r === S.room && r.shown)) return; S.room = r; r.shown = true; lampUI.room(r.id); host?.postMessage({ at: r.id }, '*'); $('rname').textContent = r.name; const w = r.r[2] - r.r[0], d = r.r[3] - r.r[1]; $('rsize').textContent = r.size === null ? r.note || '' : `${fmt(w)} × ${fmt(d)} m (${ft(w)} × ${ft(d)} ft)${r.open ? ', open plan' : ''}`; const under = { laminate: 'timber-look planks', concrete: 'polished concrete' }[STYLES[look].mat.floor], swap = under && r.floor === 'Tiles' && !/bath|yard/.test(r.id); $('rfin').textContent = `Floor: ${swap ? under + ' shown, tiles as supplied' : r.floor.toLowerCase()}. Walls: ${r.wall.toLowerCase()}.${r.note && r.size !== null ? ' ' + r.note + '.' : ''}`;
  document.querySelectorAll('#floors [data-room]').forEach(g => g.classList.toggle('here', g.dataset.room === r.id));
}

// ------------------------------------------------------------------ cutaway
const tags = $('tags'); let tagList = [];
function makeTags() { tags.replaceChildren(); tagList = S.mode !== 'cut' ? [] : ROOMS.filter(r => r.f === S.floor && r.id !== 'stair').map(r => { const b = document.createElement('button'); b.textContent = r.name; b.addEventListener('click', () => goRoom(r.id)); tags.append(b); return { b, p: new THREE.Vector3(mx((r.r[0] + r.r[2]) / 2), r.f * H1 + 0.9, (r.r[1] + r.r[3]) / 2) }; }); }
function fitOrbit() { const a = cam.aspect; O.t.set(W / 2, S.floor * H1 + 0.3, S.floor ? 7.6 : 8.6); const wide = a > 1.05; O.th = wide ? -1.02 : -0.3; O.ph = wide ? 0.62 : 0.5; O.goalR = O.r = wide ? Math.max(23.5, 31 / Math.min(a, 1.9)) : clamp(17 / a, 27, 50); }
const orbitPose = () => { const p = new THREE.Vector3(Math.sin(O.th) * Math.sin(O.ph), Math.cos(O.ph), Math.cos(O.th) * Math.sin(O.ph)).multiplyScalar(O.r).add(O.t), m = new THREE.Matrix4().lookAt(p, O.t, new THREE.Vector3(0, 1, 0)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(m), fov: 34 }; };
const walkPose = () => ({ p: new THREE.Vector3(S.x, S.eye + EYE, S.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(S.pitch, S.yaw, 0, 'YXZ')), fov: cam.aspect > 1 ? 62 : 74 });
const snap = () => ({ p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov });
function enterCut() { endTour(); S.goal = null; S.floor = S.y > 1.8 ? 1 : 0; S.mode = 'cut'; fitOrbit(); S.fly = calm ? null : { a: snap(), t: 0, d: 1.5 }; showLayers(); lift(); makeTags(); ring.visible = false; hint(touch ? 'Drag to turn, pinch to zoom. Tap a room name to step inside.' : 'Drag to turn, scroll to zoom. Click a room name to step inside.'); }
function enterWalk() { S.mode = 'walk'; S.fly = calm ? null : { a: snap(), t: 0, d: 1.4, hold: true }; if (!S.fly) showLayers(); lift(); makeTags(); S.expSnap = calm ? 1 : 0; hideHint(); }
function lift() { const c = S.mode === 'cut'; if (c) { $('rname').textContent = S.floor ? 'First floor' : 'Ground floor'; $('rsize').textContent = `Type ${S.flip ? 'A2M' : 'A2'}, intermediate unit, 20 × 70 ft lot`; $('rfin').textContent = '1,843 sq ft built-up over both floors.'; S.room && (S.room.shown = false); } $('lift').hidden = !c; document.body.classList.toggle('cut', c); $('b-cut').setAttribute('aria-pressed', c); for (const f of [0, 1]) $('b-f' + f).setAttribute('aria-pressed', S.floor === f); }
for (const f of [0, 1]) $('b-f' + f).addEventListener('click', () => { S.floor = f; O.t.y = f * H1 + 0.3; showLayers(); lift(); makeTags(); });

// ------------------------------------------------------------------ tour
function startTour() { if (S.mode === 'cut') { S.mode = 'walk'; showLayers(); lift(); makeTags(); S.fly = null; } S.goal = null; place(mx(4.75), 18.3, myaw(0), 0.02, 0); S.expSnap = 1; S.tour = { i: 0, wait: 0, stuck: 0 }; $('b-tour').setAttribute('aria-pressed', true); $('b-tour').textContent = 'Stop tour'; hideHint(); if (matchMedia('(max-width: 640px)').matches) setPlan(false); }
function endTour() { if (!S.tour) return; S.tour = null; $('b-tour').setAttribute('aria-pressed', false); $('b-tour').textContent = 'Tour'; }
const turnTo = (yaw, dt, k) => { let d = yaw - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += clamp(d * k, -1.5, 1.5) * dt; };
function runTour(dt) {
  const T = S.tour, w = TOUR[T.i]; if (w === undefined) return endTour();
  if (typeof w === 'string') { const r = ROOMS.find(q => q.id === w), cx = mx((r.r[0] + r.r[2]) / 2), cz = (r.r[1] + r.r[3]) / 2, small = (r.r[2] - r.r[0]) * (r.r[3] - r.r[1]) < 5, len = small ? 2.6 : 4.6; T.wait += dt; const base = Math.atan2(-(cx - S.x), -(cz - S.z)); turnTo(base + Math.sin((T.wait / len) * Math.PI * 2) * (small ? 0.45 : 0.6), dt, 2.2); S.pitch = lerp(S.pitch, -0.14, dt * 1.5); if (T.wait > len) { T.wait = 0; T.i++; } return; }
  const gx = mx(w[0]), gz = w[1], dx = gx - S.x, dz = gz - S.z, l = Math.hypot(dx, dz); if (l < 0.12 || T.stuck > 1.2) { T.i++; T.stuck = 0; return; }
  const nx = TOUR[T.i + 1], ahead = l < 0.7 && Array.isArray(nx) ? [mx(nx[0]), nx[1]] : [gx, gz], tx = ahead[0] - S.x, tz = ahead[1] - S.z; if (Math.hypot(tx, tz) > 0.15) turnTo(Math.atan2(-tx, -tz), dt, 2.6); S.pitch = lerp(S.pitch, -0.06, dt * 1.5); let off = Math.atan2(-dx, -dz) - S.yaw; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); const v = Math.min(l, 1.35 * dt * (off > 1.1 ? 0.25 : 1)); const m = step((dx / l) * v, (dz / l) * v, dt); T.stuck = m < v * 0.3 ? T.stuck + dt : 0; if (T.stuck > 1.19) console.warn('tour stuck at', T.i, w);
}

// ------------------------------------------------------------------ buttons
const setPlan = v => { if (v && matchMedia('(max-width: 640px)').matches) setLampPanel(false); $('plan').hidden = !v; $('b-plan').setAttribute('aria-pressed', v); };
$('b-plan').addEventListener('click', () => setPlan($('plan').hidden)); $('b-cut').addEventListener('click', () => (S.mode === 'cut' ? enterWalk() : enterCut()));
function setEve(v) { lampUI.day(!v); S.eve = v; S.envDirty = 0.45; $('b-eve').setAttribute('aria-pressed', v); document.body.classList.toggle('evening', v); }
const host = parent === window ? null : parent; // inside the website, day and evening stay in step with the page
$('b-eve').addEventListener('click', () => { setEve(!S.eve); host?.postMessage({ eve: S.eve }, '*'); });
addEventListener('message', e => {
  const d = e.data; if (!host || e.source !== host || !window.house || !d) return;
  if (typeof d.eve === 'boolean' && d.eve !== S.eve) setEve(d.eve); if (d.look) setLook(d.look, d.picks || {}); if (d.lamp) { setLamp(d.lamp); lampUI.set(lamp); } if (d.room && ROOMS.some(r => r.id === d.room) && (S.room?.id !== d.room || S.mode === 'cut')) goRoom(d.room);
});
$('b-flip').addEventListener('click', () => { S.flip = !S.flip; S.x = W - S.x; S.yaw = -S.yaw; S.goal = null; O.th = -O.th; $('b-flip').lastChild.textContent = S.flip ? 'A2' : 'A2M'; $('b-flip').setAttribute('aria-pressed', S.flip); build(); captureEnv(); lift(); makeTags(); if (S.tour) S.tour.stuck = 0; });
$('b-tour').addEventListener('click', () => (S.tour ? endTour() : startTour()));
let hintT; const hint = t => { $('hint').textContent = t; $('hint').classList.remove('gone'); clearTimeout(hintT); hintT = setTimeout(hideHint, 9000); }, hideHint = () => $('hint').classList.add('gone');

// ------------------------------------------------------------------ frame loop
function resize() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); const was = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); if (S.mode === 'cut' && Math.abs(was - cam.aspect) > 0.2) fitOrbit(); }
new ResizeObserver(resize).observe(document.body);
const BG = [new THREE.Color('#c3cfca'), new THREE.Color('#223029')]; let last = 0; const ease = t => t * t * (3 - 2 * t);
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; update(dt); draw();
}
function update(dt) {
  // light blend; ck runs 0 to 1 as the view opens into the cutaway
  const ckT = S.mode === 'cut' ? 1 : 0; S.ck = calm || S.expSnap ? ckT : clamp((S.ck || 0) + Math.sign(ckT - (S.ck || 0)) * dt * 0.95, 0, 1); if (Math.abs(ckT - S.ck) < 0.02) S.ck = ckT; const ck = ease(S.ck); applyCut(ck);
  const tm = S.eve ? 1 : 0; S.mix = calm ? tm : clamp(S.mix + Math.sign(tm - S.mix) * dt * 0.9, 0, 1); if (Math.abs(tm - S.mix) < 0.01) S.mix = tm; U.mix.value = ease(S.mix); U.glow.value = lerp(0.16, 1.5, U.mix.value); sun.intensity = SUN_I * (1 - U.mix.value) * lerp(1, 0.07, ck);
  if (S.envDirty && (S.envDirty -= dt) <= 0) { S.envDirty = 0; const k = S.mix; U.mix.value = S.eve ? 1 : 0; captureEnv(); U.mix.value = ease(k); }
  if (S.mode === 'walk' && !S.fly) {
    let f = 0, s = 0; const k = c => keys.has(c); if (k('KeyW') || k('ArrowUp')) f++; if (k('KeyS') || k('ArrowDown')) f--; if (k('KeyD')) s++; if (k('KeyA')) s--; const t = (k('ArrowLeft') || k('KeyQ') ? 1 : 0) - (k('ArrowRight') || k('KeyE') ? 1 : 0); S.yaw += t * dt * 1.7; f -= pad.y; s += pad.x;
    if (S.tour) runTour(dt); else if (S.goal && !f && !s) { const g = S.goal, dx = g.x - S.x, dz = g.z - S.z, l = Math.hypot(dx, dz), v = Math.min(l, 2.3 * dt); if (l < 0.06 || g.stuck > 0.35) S.goal = null; else { const m = step((dx / l) * v, (dz / l) * v, dt); g.stuck = m < v * 0.3 ? g.stuck + dt : 0; } S.vx = S.vz = 0; }
    else { const l = Math.max(1, Math.hypot(f, s)), sp = 2.1, sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), a = 1 - Math.exp(-dt * 12); S.vx += ((-sy * f + cy * s) / l * sp - S.vx) * a; S.vz += ((-cy * f - sy * s) / l * sp - S.vz) * a; if (Math.hypot(S.vx, S.vz) > 0.01) step(S.vx * dt, S.vz * dt, dt); }
    S.eye += (S.y - S.eye) * (1 - Math.exp(-dt * 9)); showRoom(roomAt(S.x, S.z, S.y));
  }
  // doors swing as you come near, and stand open in the cutaway
  let moving = false; const mvx = S.x - (S.px ?? S.x), mvz = S.z - (S.pz ?? S.z), mv = Math.hypot(mvx, mvz); S.px = S.x; S.pz = S.z;
  for (const d of doors) { const ex = d.mid[0] - S.x, ez = d.mid[2] - S.z, l = Math.hypot(ex, ez), same = Math.abs(S.y + 1 - d.mid[1]) < 1.6, coming = mv > 0.003 && mv < 0.5 && (ex * mvx + ez * mvz) / (mv * l + 1e-6) > 0.45; if (same && l < 1.5 && (coming || l < 0.36)) d.hold = 1.6; else d.hold = (d.hold || 0) - dt; const near = S.mode === 'cut' || (same && l < 1.7 && d.hold > 0), k = clamp(d.k + (near ? 1 : -1) * dt * (near ? 2.8 : 1.2), 0, 1); if (k !== d.k) { d.k = k; moving = true; for (const m of d.meshes) m.rotation.y = d.swing * ease(k); } } if (moving && S.mode === 'walk' && !S.eve) renderer.shadowMap.needsUpdate = true;
  if (!calm) for (const f of H.fans) for (const m of dyn[f.dyn]) m.rotation.y += dt * (S.mode === 'cut' ? 1 : 3.2);
  // camera
  O.r = lerp(O.r, O.goalR, 1 - Math.exp(-dt * 10)); let pose = S.mode === 'cut' ? orbitPose() : walkPose();
  if (S.fly) { const F = S.fly; F.t += dt / F.d; const e = ease(clamp(F.t, 0, 1)); pose = { p: F.a.p.clone().lerp(pose.p, e), q: F.a.q.clone().slerp(pose.q, e), fov: lerp(F.a.fov, pose.fov, e) }; if (F.t >= 1) { S.fly = null; if (F.hold) showLayers(); } }
  { const w = view.clientWidth, h = view.clientHeight, want = S.mode === 'cut' && !$('plan').hidden && w > 640 ? $('plan').offsetWidth / 2 : 0; S.off = lerp(S.off || 0, want, calm ? 1 : 1 - Math.exp(-dt * 5)); if (S.off > 0.5) { cam.setViewOffset(w, h, -S.off, 0, w, h); S.shift = 1; } else if (S.shift) { cam.clearViewOffset(); S.shift = 0; } }
  cam.position.copy(pose.p); cam.quaternion.copy(pose.q); if (Math.abs(cam.fov - pose.fov) > 0.01) { cam.fov = pose.fov; cam.updateProjectionMatrix(); } sky.position.copy(cam.position); cam.updateMatrixWorld();
  if (ck > 0) skyMat.uniforms.bg.value.copy(BG[0]).lerp(BG[1], U.mix.value);
  // eye adapts to the room
  const e = meta.rooms[(S.room || ROOMS[0]).id], day = e.day + FILL * e.eve, out = (S.room || ROOMS[0]).out, inn = v => clamp(1.5 / Math.pow(v, 0.62), 0.6, 7); let tgt = out ? lerp(0.68, 1.9, U.mix.value) : lerp(inn(day), inn(e.eve) * 0.45, U.mix.value); tgt = Math.exp(lerp(Math.log(tgt), Math.log(lerp(4.6, 3.6, U.mix.value)), ck)); S.exp = S.expSnap || (ck > 0 && ck < 1) ? tgt : S.exp * Math.exp((Math.log(tgt / S.exp)) * (1 - Math.exp(-dt * 2.4))); S.expSnap = 0; renderer.toneMappingExposure = S.exp;
  for (const m of matCache.values()) if (m.userData.name === 'glass') { m.color.setScalar(0.02); m.opacity = 0.12; } U.out.value = lerp(Math.min(1, lerp(1.25, 2.6, U.mix.value) / S.exp), 0.6, ck);
  for (let f = 0; f < 2; f++) { const on = (S.mode === 'cut' ? S.floor : S.y > 1.8 ? 1 : 0) === f; $('fig' + f).classList.toggle('now', on); marks[f].style.display = (S.y > 1.8 ? 1 : 0) === f ? '' : 'none'; marks[f].setAttribute('transform', `translate(${S.x} ${S.z}) rotate(${(-S.yaw * 180) / Math.PI})`); }
  if (tagList.length) { const w = view.clientWidth, h = view.clientHeight, v = new THREE.Vector3(); for (const t of tagList) { v.copy(t.p).project(cam); t.b.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px)`; t.b.style.visibility = S.fly ? 'hidden' : 'visible'; } }
}
function draw() { for (const m of mirrors) m.mesh.material = m.std; const m = mirrors.filter(m => m.live()).sort((a, b) => a.p.distanceTo(cam.position) - b.p.distanceTo(cam.position))[0]; const r = ring.visible; if (m) { ring.visible = false; m.render(); ring.visible = r; } renderer.render(scene, cam); }

// ------------------------------------------------------------------ lamps: colour temperature and CRI
let lamp = { ...LAMP };
function setLamp(v) { lamp = { ...lamp, ...v }; U.lamp.value.set(...tint(lamp.k)); U.cri.value.set(...rendering(lamp.k, lamp.cri)); S.envDirty = 0.35; }
const lampUI = controls($('lampbox'), lamp, v => { setLamp(v); host?.postMessage({ lamp }, '*'); }, () => { setEve(true); host?.postMessage({ eve: true }, '*'); });
const setLampPanel = v => { $('lamp').hidden = !v; $('b-lamp').setAttribute('aria-pressed', v); document.body.classList.toggle('lit', v); if (v && matchMedia('(max-width: 640px)').matches) setPlan(false); };
$('b-lamp').addEventListener('click', () => setLampPanel($('lamp').hidden));

// ------------------------------------------------------------------ styles
async function loadLight(id, progress, begin) {
  begin?.(); const m = await (await fetch(`light/${id}.json`)).json(), total = m.bytes.day + m.bytes.eve, got = { day: 0, eve: 0 };
  const load = async n => { const r = await fetch(`light/${id}-${n}.jpg`), rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[n] += value.length; progress?.(Math.min(1, (got.day + got.eve) / total)); } const bmp = await createImageBitmap(new Blob(parts, { type: 'image/jpeg' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = new THREE.Texture(bmp); t.flipY = false; t.channel = 1; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const [day, eve] = await Promise.all([load('day'), load('eve')]); return { meta: m, day, eve };
}
let asked = 0;
async function setLook(id, nextPicks = {}) { // swap furniture, light and colours, keeping the visitor where they stand
  if (!STYLES[id]) return; const mine = ++asked; picks = nextPicks;
  if (id === look) { repaint(paints(picks)); S.envDirty = 0.35; return; }
  const busy = $('busy'); busy.hidden = false; busy.firstElementChild.textContent = 'Changing to ' + STYLES[id].name; try { lit[id] ||= await loadLight(id, k => busy.style.setProperty('--k', k)); } catch (e) { console.error(e); if (mine === asked) { busy.firstElementChild.textContent = 'That style could not load. Check the connection and try again.'; setTimeout(() => (busy.hidden = true), 4000); host?.postMessage({ failed: id, look }, '*'); } return; }
  if (mine !== asked) return; await new Promise(r => setTimeout(r, 30)); endTour(); S.goal = null;
  look = id; coat = paints(picks); const L = lit[id]; meta = L.meta; dayTex = L.day; U.eveMap.value = L.eve; U.log.value.set(...meta.log); for (const m of matCache.values()) m.lightMap = dayTex;
  build(); if (hits(S.x, S.y, S.z).length) { const r = S.room || ROOMS[1], [x, z, a, p] = r.v; place(mx(x), z, myaw(a), p, r.f); } const k = U.mix.value; U.mix.value = S.eve ? 1 : 0; captureEnv(); U.mix.value = k; S.envDirty = 0; S.expSnap = 1; S.room = null; lift(); makeTags(); if (S.mode === 'walk') showRoom(roomAt(S.x, S.z, S.y)); busy.hidden = true; host?.postMessage({ look }, '*');
}

// ------------------------------------------------------------------ links: #kitchen, #kitchen;evening;loft;wall=8d8455
function linked() { const l = readLink(location.hash), r = ROOMS.find(q => q.id === l.room); return r || l.style || l.eve || l.lamp || Object.keys(l.picks).length ? { r, eve: l.eve, style: l.style, picks: l.picks, lamp: l.lamp } : null; }
addEventListener('hashchange', () => { const l = linked(); if (!l || !meta) return; if (l.eve !== S.eve) setEve(l.eve); if (l.r) goRoom(l.r.id); if (l.lamp) { setLamp(l.lamp); lampUI.set(lamp); } if (l.style && (l.style !== look || JSON.stringify(l.picks) !== JSON.stringify(picks))) setLook(l.style, l.picks); });

// ------------------------------------------------------------------ start
async function start(saved) {
  const bar = $('bar').firstElementChild, say = t => ($('ltext').textContent = t);
  try {
    const link = !saved && linked(); look = STYLES[saved?.look] ? saved.look : link?.style || 'nordic'; picks = saved?.picks || link?.picks || {}; setLamp(saved?.lamp || link?.lamp || {}); lampUI.set(lamp); coat = paints(picks); lit[look] = await loadLight(look, k => (bar.style.width = k * 92 + '%'), () => say('Letting the light in')); meta = lit[look].meta; dayTex = lit[look].day; U.eveMap.value = lit[look].eve; U.log.value.set(...meta.log); say('Moving the furniture'); await new Promise(r => setTimeout(r, 30));
    TEX = makeTextures(THREE, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
    if (saved && typeof saved.x === 'number') { S.flip = !!saved.flip; S.eve = !!saved.eve; Object.assign(S, { x: saved.x, y: saved.y, z: saved.z, eye: saved.y, yaw: saved.yaw, pitch: saved.pitch }); if (S.flip) { $('b-flip').lastChild.textContent = 'A2'; $('b-flip').setAttribute('aria-pressed', true); } }
    const spot = link?.r; if (link) S.eve = link.eve; if (spot) { const [x, z, yaw, pitch] = spot.v; place(x, z, yaw, pitch, spot.f); }
    build(); resize(); if (spot) { const [x, z, yaw, pitch] = spot.v; place(mx(x), z, myaw(yaw), pitch, spot.f); }
    if (S.eve) { setEve(true); S.mix = 1; } U.mix.value = S.mix; captureEnv(); S.envDirty = 0; S.expSnap = 1; showRoom(roomAt(S.x, S.z, S.y)); if (matchMedia('(max-width: 640px)').matches || readLink(location.hash).bare) setPlan(false); $('b-lamp').hidden = readLink(location.hash).bare; lampUI.day(!S.eve);
    bar.style.width = '100%'; if (!saved && !spot && !calm) S.fly = { a: { p: new THREE.Vector3(mx(2.2), 2.5, 28.5), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.07, myaw(-0.05), 0, 'YXZ')), fov: 50 }, t: -0.25, d: 3.4 }; requestAnimationFrame(t => { last = t; tick(t); $('load').classList.add('done'); }); hint(touch ? 'Tap the floor to walk there. Drag to look around.' : 'Click the floor to walk there, drag to look. W A S D and arrow keys work too.');
    window.claude?.hot?.snapshot?.(() => ({ x: S.x, y: S.y, z: S.z, yaw: S.yaw, pitch: S.pitch, flip: S.flip, eve: S.eve, look, picks, lamp }));
    host?.postMessage({ ready: true }, '*');
    window.house = { S, O, TOUR, ROOMS, step, place, goRoom, enterCut, enterWalk, setEve, update, renderer, cam, setLook, setLamp, repaint, get look() { return look; }, get coat() { return coat; } };
  } catch (e) { console.error(e); say('The model could not load here. Reload the page to try again.'); }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
