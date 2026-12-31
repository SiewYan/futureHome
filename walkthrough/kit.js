// kit.js: geometry helpers, lightmap unwrapping and packing.
// Runs in the browser and in Node (the light bake uses the same code), so the lightmap layout always matches.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeKit(THREE) {
  const V3 = THREE.Vector3;

  // Box with rounded edges. s = segments per corner.
  function rbox(w, h, d, r, s = 1) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), half = 0.5 / n;
    const p = g.attributes.position, q = g.attributes.normal, v = new V3();
    const b = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < p.count; i++) {
      const a = [p.getX(i), p.getY(i), p.getZ(i)], S = a.map(Math.sign);
      v.set(a[0] - S[0] * half, a[1] - S[1] * half, a[2] - S[2] * half).normalize();
      p.setXYZ(i, S[0] * b[0] + v.x * r, S[1] * b[1] + v.y * r, S[2] * b[2] + v.z * r);
      q.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }

  // Soft box: rounded, subdivided, with a crowned top and optional wrinkles. For cushions, mattresses, duvets.
  function soft(w, h, d, r, crown = 0, k = 4, wrinkle = 0, seed = 1) {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const ticks = (L, k) => {
      const a = [0, 0.3 * r, r];
      for (let i = 1; i < k; i++) a.push(r + ((L - 2 * r) * i) / k);
      a.push(L - r, L - 0.3 * r, L);
      return a.map(t => t - L / 2);
    };
    const tx = ticks(w, k), ty = ticks(h, 1), tz = ticks(d, k);
    const g = new THREE.BoxGeometry(1, 1, 1, tx.length - 1, ty.length - 1, tz.length - 1);
    const p = g.attributes.position, v = new V3(), c = new V3();
    for (let i = 0; i < p.count; i++) {
      v.set(tx[Math.round((p.getX(i) + 0.5) * (tx.length - 1))], ty[Math.round((p.getY(i) + 0.5) * (ty.length - 1))], tz[Math.round((p.getZ(i) + 0.5) * (tz.length - 1))]);
      c.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
      v.sub(c); if (v.lengthSq() > 1e-12) v.setLength(r); v.add(c);
      const u = (2 * v.x) / w, t = (2 * v.z) / d;
      if (v.y > 0) v.y += crown * (1 - u * u) * (1 - t * t);
      if (wrinkle) {
        const n = Math.sin(v.x * 9 + seed + 2 * Math.sin(v.z * 5 + seed)) * Math.sin(v.z * 7 + seed * 2 + 1.5 * Math.sin(v.x * 4)) + 0.6 * Math.sin(v.x * 17 + v.z * 13 + seed * 3);
        const m = n * wrinkle;
        if (Math.abs(u) > 0.97) v.x += m * 0.8 * Math.sign(u); if (Math.abs(t) > 0.97) v.z += m * 0.8 * Math.sign(t);
        if (v.y > 0) v.y += m;
      }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    weldNormals(g);
    return g;
  }

  // Smooth normals across BoxGeometry's split sides.
  function weldNormals(g) {
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, m = new Map();
    const key = i => Math.round(p.getX(i) * 5e3) + ',' + Math.round(p.getY(i) * 5e3) + ',' + Math.round(p.getZ(i) * 5e3);
    for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); }
    for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  }

  // Scatter pillow lying flat: two bulged sheets with a seam.
  function pillow(w, d, t, n = 8) {
    const pos = [], idx = [];
    for (const s of [1, -1]) {
      const o = pos.length / 3;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const u = (2 * i) / n - 1, v = (2 * j) / n - 1;
        const y = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.6);
        pos.push((u * w) / 2 * (1 - 0.05 * (1 - v * v)), (s * y * t) / 2, (v * d) / 2 * (1 - 0.05 * (1 - u * u)));
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const a = o + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1;
        s > 0 ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // Pleated curtain, hanging from y = h to 0, centred on x.
  function pleats(w, h, folds, amp) {
    const nx = folds * 8, ny = 3, pos = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const a = (i / nx) * folds * Math.PI * 2, k = amp * (0.7 + 0.45 * (1 - j / ny));
      pos.push((i / nx - 0.5) * w + Math.sin(a * 2) * amp * 0.25, (h * j) / ny, Math.sin(a) * k); uv.push(i / nx, j / ny);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    g.userData.size = [w * 1.4, h];
    return g;
  }

  // One leaf, stem at the origin, growing along +z and drooping by `bend`.
  function leaf(len, wid, bend, n = 5) {
    const pos = [], idx = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) * 0.5 + 0.002, a = bend * t;
      const z = len * t * Math.cos(a * 0.6), y = -len * t * Math.sin(a * 0.6);
      pos.push(-w, y + w * 0.35, z, 0, y, z, w, y + w * 0.35, z);
      if (j < n) { const o = j * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // Extrude a closed outline [[a,b],...] by `depth` along x; a runs along z, b along y.
  function prismX(pts, depth) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.translate(depth, 0, 0);
    return g;
  }

  // Skin a list of closed rings (same point count) into a smooth body, capped at both ends.
  function loft(rings) {
    const k = rings[0].length, pos = [], idx = [];
    rings.forEach(r => r.forEach(p => pos.push(...p)));
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < k; j++) {
      const a = i * k + j, b = i * k + ((j + 1) % k), c = a + k, d = b + k; idx.push(a, b, c, b, d, c);
    }
    for (const [e, f] of [[0, 1], [rings.length - 1, 0]]) {
      const o = pos.length / 3, r = rings[e], m = [0, 1, 2].map(i => r.reduce((s, p) => s + p[i], 0) / k);
      r.forEach(p => pos.push(...p)); pos.push(...m);
      for (let j = 0; j < k; j++) f ? idx.push(o + ((j + 1) % k), o + j, o + k) : idx.push(o + j, o + ((j + 1) % k), o + k);
    }
    const g = new THREE.BufferGeometry();
    // make sure the skin faces outward
    let vol = 0; const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    for (let i = 0; i < (rings.length - 1) * k * 6; i += 3) { const [a, b, c] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])]; vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  return { rbox, soft, pillow, pleats, leaf, prismX, loft, weldNormals };
}

// ---------------------------------------------------------------- lightmap layout
// Every piece is cut into charts: one per facing direction ("box"), one from its own uv ("uv"), or one shared texel ("dot").
export function unwrap(THREE, prims, size, density) {
  const charts = [], out = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), PAD = 1;
  prims.forEach((P, pi) => {
    const g = P.geo, p = g.attributes.position, q = g.attributes.normal, tuv = g.attributes.uv;
    const index = g.index ? g.index.array : null, count = index ? index.length : p.count;
    const groups = new Map(), at = i => (index ? index[i] : i), mode = P.lm || 'box';
    for (let t = 0; t < count; t += 3) {
      const a = at(t), b = at(t + 1), c = at(t + 2);
      let k = 0;
      if (mode === 'box') {
        const x = q.getX(a) + q.getX(b) + q.getX(c), y = q.getY(a) + q.getY(b) + q.getY(c), z = q.getZ(a) + q.getZ(b) + q.getZ(c);
        const X = Math.abs(x), Y = Math.abs(y) * 1.001, Z = Math.abs(z) * 0.999;
        k = Y >= X && Y >= Z ? (y > 0 ? 2 : 3) : X >= Z ? (x > 0 ? 0 : 1) : z > 0 ? 4 : 5;
      }
      let G = groups.get(k); if (!G) groups.set(k, (G = { k, map: new Map(), verts: [], tris: [] }));
      for (const i of [a, b, c]) { let j = G.map.get(i); if (j === undefined) { j = G.verts.length; G.map.set(i, j); G.verts.push(i); } G.tris.push(j); }
    }
    nm.getNormalMatrix(P.m);
    const flip = P.m.determinant() < 0;
    for (const G of [...groups.values()].sort((a, b) => a.k - b.k)) {
      if (P.skip && P.skip.includes(G.k)) continue;
      const N = G.verts.length, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), st = new Float32Array(N * 2);
      let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
      G.verts.forEach((i, j) => {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        v.set(x, y, z).applyMatrix4(P.m); pos.set([v.x, v.y, v.z], j * 3);
        n.set(q.getX(i), q.getY(i), q.getZ(i)).applyMatrix3(nm).normalize(); nor.set([n.x, n.y, n.z], j * 3);
        // projected metres, used for texture scale
        let a, b;
        if (mode === 'uv') { const s = g.userData.size || [1, 1]; a = tuv.getX(i) * s[0]; b = tuv.getY(i) * s[1]; }
        else if (G.k === 2 || G.k === 3) { a = x; b = z; } else if (G.k < 2) { a = z; b = y; } else { a = x; b = y; }
        st[j * 2] = a; st[j * 2 + 1] = b;
        u0 = Math.min(u0, a); u1 = Math.max(u1, a); w0 = Math.min(w0, b); w1 = Math.max(w1, b);
      });
      const D = density * (P.d || 1), sz = L => (mode === 'dot' ? 1 : Math.max(2, Math.ceil(Math.round(L * D * 1000) / 1000 - 0.01) + 1));
      const cw = sz(u1 - u0), ch = sz(w1 - w0);
      for (let j = 0; j < N; j++) {
        const a = st[j * 2], b = st[j * 2 + 1], fa = u1 > u0 ? (a - u0) / (u1 - u0) : 0, fb = w1 > w0 ? (b - w0) / (w1 - w0) : 0;
        if (P.fit) { uv[j * 2] = P.fit < 0 ? 1 - fa : fa; uv[j * 2 + 1] = G.k === 2 ? 1 - fb : fb; }
        else if (P.grain || ((P.mat === 'wood' || P.mat === 'clad') && w1 - w0 > u1 - u0)) { uv[j * 2] = b; uv[j * 2 + 1] = a; }
        else { uv[j * 2] = a; uv[j * 2 + 1] = b; }
        if (P.uvo) { uv[j * 2] += P.uvo; uv[j * 2 + 1] += P.uvo * 1.7; }
        st[j * 2] = cw === 1 ? 0.5 : 0.5 + fa * (cw - 1); st[j * 2 + 1] = ch === 1 ? 0.5 : 0.5 + fb * (ch - 1);
      }
      const C = { prim: P, pi, k: G.k, pos, nor, uv, st, tris: flip ? G.tris.map((_, i) => G.tris[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]) : G.tris, cw, ch, id: charts.length, dot: mode === 'dot' };
      charts.push(C);
    }
  });
  // shelf packing, tallest first
  const order = charts.slice().sort((a, b) => b.ch - a.ch || b.cw - a.cw || a.id - b.id);
  let x = 0, y = 0, rowH = 0, hash = 17;
  for (const c of order) {
    const w = c.cw + PAD * 2, h = c.ch + PAD * 2;
    if (x + w > size) { x = 0; y += rowH; rowH = 0; }
    rowH = Math.max(rowH, h); c.x = x + PAD; c.y = y + PAD; x += w;
    hash = (Math.imul(hash, 31) + c.x * 4099 + c.y * 7 + c.cw * 13 + c.ch) | 0;
  }
  return { charts, height: y + rowH, hash };
}

// Largest density whose charts still fit the square atlas.
export function fitDensity(THREE, prims, size, lo = 8, hi = 80) {
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; unwrap(THREE, prims, size, m).height <= size ? (lo = m) : (hi = m); }
  return Math.floor(lo * 4) / 4;
}
