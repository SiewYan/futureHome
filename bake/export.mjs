import * as THREE from 'three'; import fs from 'fs';
import { buildHouse, MATS } from '../walkthrough/house.js'; import { unwrap } from '../walkthrough/kit.js'; import { STYLES } from '../walkthrough/styles.js';
const SIZE = 2048, DENS = +(process.argv[2] || 32);
const STYLE = STYLES[process.argv[3] || 'nordic'], H = buildHouse(THREE, STYLE), U = unwrap(THREE, H.prims, SIZE, DENS); if (U.height > SIZE) throw 'too tall ' + U.height;
let nv = 0, nt = 0; U.charts.forEach(c => { nv += c.pos.length / 3; nt += c.tris.length / 3; });
const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), alb = new Float32Array(nv * 3), idx = new Uint32Array(nt * 3), fl = new Uint32Array(nt), ch = new Uint32Array(nt), ct = new Int32Array(U.charts.length * 5);
const col = new THREE.Color(); let v = 0, t = 0;
U.charts.forEach((c, ci) => { const P = c.prim, m = MATS[P.mat]; if (!m) throw 'mat ' + P.mat; col.set((P.ft?.[c.k] || P).tint); const k = m.avg * (m.metal ? 0.55 : 1);
  pos.set(c.pos, v * 3); nor.set(c.nor, v * 3); for (let i = 0; i < c.pos.length / 3; i++) { uv[(v + i) * 2] = c.x + c.st[i * 2]; uv[(v + i) * 2 + 1] = c.y + c.st[i * 2 + 1]; alb.set([col.r * k, col.g * k, col.b * k], (v + i) * 3); }
  const flag = (P.noocc || c.dot || P.thin && P.mat !== 'drape' || P.open || m.clear ? 0 : 1) | (m.two || P.two || P.thin ? 2 : 0) | (c.dot ? 4 : 0) | (P.layer === 'street' ? 8 : 0) | (P.mat === 'leaf' ? 16 : 0);
  for (let i = 0; i < c.tris.length; i += 3) { idx[t * 3] = v + c.tris[i]; idx[t * 3 + 1] = v + c.tris[i + 1]; idx[t * 3 + 2] = v + c.tris[i + 2]; fl[t] = flag; ch[t] = ci; t++; }
  ct.set([c.x, c.y, c.cw, c.ch, flag], ci * 5); v += c.pos.length / 3; });
const L = new Float32Array(H.lights.length * 12); H.lights.forEach((l, i) => L.set([...l.p, ...l.d, ...l.c.map(x => x * l.I), l.r, l.k || 0, l.omni || 0], i * 12));
const b = a => Buffer.from(a.buffer); fs.writeFileSync('bake/scene.bin', Buffer.concat([b(new Uint32Array([SIZE, nv, nt, U.charts.length, H.lights.length])), b(pos), b(nor), b(uv), b(alb), b(idx), b(fl), b(ch), b(ct), b(L)]));
const sm = new Uint8Array(SIZE * SIZE); U.charts.forEach(c => { if (Math.min(c.cw, c.ch) <= 3) for (let y = -1; y <= c.ch; y++) for (let x = -1; x <= c.cw; x++) sm[(c.y + y) * SIZE + c.x + x] = 1; }); fs.writeFileSync('bake/small.raw', sm);
fs.writeFileSync('bake/meta.json', JSON.stringify({ size: SIZE, density: DENS, hash: U.hash })); console.log(STYLE.id, nv, nt, U.charts.length, U.height, U.hash);
