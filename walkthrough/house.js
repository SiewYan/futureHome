// house.js: builds the whole house (shell, stairs, fittings, furniture, street) as a flat list of pieces.
// Edit furniture here. Positions are metres on the A2 plan; plan.js holds the walls, doors and rooms.
import { makeKit, rng } from './kit.js';
import { W, H1, CEIL0, CEIL1, RISE, XL, XR, FRONT, REAR, WALLS, DOORS } from './plan.js';
import { STYLES } from './styles.js';
import { makeSets } from './sets.js';

// Average reflectance of each texture (used by the light bake) and surface settings.
export const MATS = {
  paint: { avg: 1, rough: 0.92 }, tileF: { avg: 0.93, rough: 0.28 }, tileB: { avg: 0.94, rough: 0.22 }, tileBf: { avg: 0.9, rough: 0.45 },
  laminate: { avg: 0.86, rough: 0.42 }, imprint: { avg: 0.85, rough: 0.8 }, asphalt: { avg: 0.9, rough: 0.95 }, grass: { avg: 0.85, rough: 1 },
  stone: { avg: 0.95, rough: 0.18 }, wood: { avg: 0.88, rough: 0.5 }, lac: { avg: 1, rough: 0.42 }, matte: { avg: 1, rough: 0.85 },
  fabric: { avg: 0.92, rough: 1 }, weave: { avg: 0.82, rough: 1 }, rugA: { avg: 0.8, rough: 1 }, rugB: { avg: 0.75, rough: 1 }, rugC: { avg: 0.8, rough: 1 },
  metal: { avg: 0.9, rough: 0.38, metal: 1 }, chrome: { avg: 1, rough: 0.1, metal: 1 }, ceramic: { avg: 1, rough: 0.12 }, gloss: { avg: 1, rough: 0.08 },
  carpaint: { avg: 1, rough: 0.22 }, leaf: { avg: 1, rough: 0.6, two: 1 }, glow: { avg: 1, rough: 1 }, glass: { avg: 1, rough: 0.03, clear: 0.1 }, pane: { avg: 1, rough: 0.04, clear: 0.13 },
  sheer: { avg: 1, rough: 1, clear: 0.62, two: 1 }, drape: { avg: 0.92, rough: 1, two: 1 }, mirror: { avg: 0.9, rough: 0.02, metal: 1 }, clad: { avg: 0.85, rough: 0.6 },
  lime: { avg: 0.93, rough: 0.95 }, concrete: { avg: 0.86, rough: 0.36 }, brick: { avg: 0.76, rough: 0.92 }, zellige: { avg: 0.91, rough: 0.14 }, leather: { avg: 0.88, rough: 0.42 }, velvet: { avg: 0.93, rough: 0.78 }, cane: { avg: 0.74, rough: 0.75, two: 1 }, tileP: { avg: 0.55, rough: 0.24 },
  rugK: { avg: 0.45, rough: 1 }, rugJ: { avg: 0.78, rough: 1 }, rugI: { avg: 0.3, rough: 1 }, rugP: { avg: 0.65, rough: 1 }, art6: { avg: 0.3, rough: 0.7 }, art6b: { avg: 0.5, rough: 0.7 }, art7: { avg: 0.6, rough: 0.7 }, art7b: { avg: 0.55, rough: 0.7 }, art8: { avg: 0.7, rough: 0.7 }, art9: { avg: 0.15, rough: 0.7 },
  sleeve0: { avg: 0.5, rough: 0.5 }, sleeve1: { avg: 0.2, rough: 0.5 }, sleeve2: { avg: 0.3, rough: 0.5 }, sleeve3: { avg: 0.4, rough: 0.5 },
  screen: { avg: 0.1, rough: 0.1 }, photo0: { avg: 0.35, rough: 0.2 }, photo1: { avg: 0.45, rough: 0.2 }, photo2: { avg: 0.4, rough: 0.2 }, photo3: { avg: 0.35, rough: 0.2 }, photo4: { avg: 0.4, rough: 0.2 },
  art0: { avg: 0.6, rough: 0.7 }, art1: { avg: 0.6, rough: 0.7 }, art2: { avg: 0.6, rough: 0.7 }, art3: { avg: 0.6, rough: 0.7 }, art4: { avg: 0.6, rough: 0.7 }, art5: { avg: 0.6, rough: 0.7 },
};

// '@name' colours come from the chosen style in styles.js; plain hex colours stay the same in every style
const OAK = '@wood', LIGHTOAK = '@woodlight', WALNUT = '@wooddark', WHITE = '@trim', SAGE = '@sage', FOREST = '@forest', TERRA = '@accent', OCHRE = '@accent2',
  NAVY = '@navy', DUST = '@dust', OAT = '#dccfb9', CHAR = '#45443f', BLACK = '#22211f', LINEN = '#efe8da', CLAY = '@clay', STEEL = '#c3c5c4', BRASS = '@brass', EXT = '#f3efe5', BRONZE = '#3b3530';

export function buildHouse(THREE, S = STYLES.nordic) {
  const K = makeKit(THREE), R = rng(7), PI = Math.PI;
  const prims = [], caps = [], solids = [], lights = [], doors = [], fans = [], mirrors = [], walls = [], glass = [];
  let M = new THREE.Matrix4(), ctx = { layer: 'shell', f: 0 };

  // ------------------------------------------------------------ placing pieces
  const set = (o, fn) => { const s = ctx; ctx = { ...ctx, ...o }; fn(); ctx = s; };
  const at = (x, y, z, ry, fn, rx = 0, rz = 0) => {
    const s = M; M = M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    fn(); M = s;
  };
  const tone = t => (t[0] === '@' ? S.pal[t.slice(1)] : t), role = t => (t[0] === '@' ? t.slice(1) : undefined);
  const put = (geo, mat, tint = '#ffffff', o = {}) => { const P = { geo, m: M.clone(), mat, ...ctx, ...o, tint: tone(tint), role: role(tint) }; if (o.ft) P.ft = Object.fromEntries(Object.entries(o.ft).map(([k, t]) => [k, { tint: tone(t), role: role(t) }])); prims.push(P); };
  // box from its centre in plan and its underside height
  const box = (w, h, d, x, y, z, mat, tint, o = {}) => { const g = o.r ? K.rbox(w, h, d, o.r, o.s || 1) : new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); put(g, mat, tint, o); };
  // box from its extents
  const slab = (x0, x1, y0, y1, z0, z1, mat, tint, o = {}) => { if (ctx.layer === 'shell') caps.push({ f: ctx.f, r: [x0, x1, z0, z1], y0, y1 }); box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, mat, tint, o); };
  const cyl = (r, h, x, y, z, mat, tint, o = {}) => { const g = new THREE.CylinderGeometry(o.top ?? r, r, h, o.n || 20, 1, !!o.open); g.translate(x, y + h / 2, z); put(g, mat, tint, o); };
  const ball = (r, x, y, z, mat, tint, o = {}) => { const g = new THREE.SphereGeometry(r, o.n || 18, (o.n || 18) >> 1); if (o.sy) g.scale(1, o.sy, 1); g.translate(x, y, z); put(g, mat, tint, o); };
  const tube = (pts, r, mat, tint, o = {}) => { const c = o.sharp ? new THREE.CurvePath() : new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed, 'catmullrom', 0.5); if (o.sharp) for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i]))); put(new THREE.TubeGeometry(c, o.seg || pts.length * 6, r, o.n || 8, !!o.closed), mat, tint, { lm: 'dot', ...o }); };
  const rod = (a, b, r, mat, tint, o = {}) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(o.r2 ?? r, r, A.distanceTo(B), o.n || 10, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); put(g, mat, tint, o); };
  const turned = (pts, x, y, z, mat, tint, o = {}) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.n || 24); g.translate(x, y, z); let len = 0, rm = 0; pts.forEach((p, i) => { rm = Math.max(rm, p[0]); if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); }); g.userData.size = [rm * 4.4, len]; put(g, mat, tint, { lm: 'uv', ...o }); };
  const cush = (w, h, d, x, y, z, mat, tint, o = {}) => { const g = K.soft(w, h, d, o.r ?? 0.05, o.crown ?? 0.02, o.k || 4, o.wr || 0, o.seed || 1); g.translate(x, y + h / 2, z); put(g, mat, tint, o); };
  const flat = (w, d, x, y, z, mat, tint, o = {}) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-PI / 2); g.translate(x, y, z); put(g, mat, tint, o); };
  const card = (w, h, x, y, z, mat, tint, o = {}) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y + h / 2, z); put(g, mat, tint, o); };
  // something you cannot walk through: footprint in local coordinates
  const solid = (x0, x1, z0, z1, y0 = 0, y1 = 1, o = {}) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], v = new THREE.Vector3();
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { v.set(x, y, z).applyMatrix4(M); [v.x, v.y, v.z].forEach((c, i) => { b[i] = Math.min(b[i], c); b[i + 3] = Math.max(b[i + 3], c); }); }
    solids.push({ b, f: ctx.f, ...o });
  };
  const wpos = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(M); return [v.x, v.y, v.z]; };
  const wdir = (x, y, z) => { const v = new THREE.Vector3(x, y, z).transformDirection(M); return [v.x, v.y, v.z]; };
  const lamp = (x, y, z, o) => lights.push({ p: wpos(x, y, z), d: wdir(0, -1, 0), ...o });

  // ------------------------------------------------------------ shell
  const slabWall = (x0, x1, y0, y1, z0, z1, mat, tint, o) => { slab(x0, x1, y0, y1, z0, z1, mat, tint, o); solids.push({ b: [x0, y0, z0, x1, y1, z1], f: ctx.f, wall: 1 }); };
  const indoors = (f, x, z) => (x > XL - 0.01 && x < XR + 0.01 && z > 2.56 && z < 13.4) || (z > 0.1 && z < 2.56 && (f ? x > 1.4 && x < 4.7 : x > 2.15 && x < 4.7)) || (z > 1.55 && z < 2.6 && x > XL - 0.01 && x < 2.1);
  function wall(w) {
    const [x0, x1, z0, z1] = w.r, alongX = x1 - x0 > z1 - z0, y = w.f * H1, top = y + (w.h || (w.f ? CEIL1 - H1 : CEIL0));
    const piece = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.004 || y1 - y0 < 0.004) return;
      const r = alongX ? [s0, s1, z0, z1] : [x0, x1, s0, s1];
      const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, e = 0.05, ft = {}; for (const [k, x, z] of [[0, r[1] + e, cz], [1, r[0] - e, cz], [4, cx, r[3] + e], [5, cx, r[2] - e]]) if (!indoors(w.f, x, z)) ft[k] = EXT;
      slabWall(r[0], r[1], y0, y1, r[2], r[3], S.mat.wall, w.f ? '@wallup' : '@wall', { skip: y0 <= y + 0.001 && !w.drop ? [3] : [], ft });
      walls.push({ f: w.f, r, y0: y0 - y, y1: y1 - y });
    };
    set({ layer: 'shell', f: w.f }, () => {
      let s = alongX ? x0 : z0; const e = alongX ? x1 : z1;
      for (const [a, b, lo, hi] of w.o || []) { piece(s, a, y, top); if (lo > 0) piece(a, b, y, y + lo); piece(a, b, y + hi, top); s = b; }
      piece(s, e, y - (w.drop || 0), top);
      if (w.h) { const p = 0.02; slab(x0 - p, x1 + p, top, top + 0.03, z0 - p, z1 + p, 'wood', OAK, { r: 0.006, grain: !alongX }); }
    });
  }
  WALLS.forEach(wall);
  if (S.id !== 'nordic') set({ layer: 'shell', f: 0 }, () => slab(XL, XL + 0.004, -0.3, CEIL0, 0.573, 1.453, 'paint', EXT)); // the open yard keeps the outside colour

  // floors and slabs
  const FT = '@floor', LAM = '@floorup', FM = S.mat.floor;
  set({ layer: 'floor', f: 0 }, () => {
    slab(-0.075, 6.175, -0.2, 0, 2.626, 13.44, FM, FT); slab(-0.075, 2.143, -0.2, 0, 1.47, 2.626, FM, FT);
    slab(2.143, 4.774, -0.2, 0, 0, 2.626, 'tileBf', '#b9b2a6');
  });
  set({ layer: 'floor', f: 1 }, () => {
    const C = (a, b, c, d) => slab(a, b, CEIL0, H1 - 0.02, c, d, 'paint', '@ceil', { skip: [2] });
    C(1.326, 4.779, 0, 2.551); C(-0.075, 1.326, 0.568, 2.551); C(-0.075, 6.175, 2.551, 6.148); C(-0.075, 4.419, 6.148, 7.25); C(-0.075, 4.229, 7.25, 10.435); C(-0.075, 6.175, 10.435, 13.44); C(XR, 6.175, 6.148, 10.435); slab(XR, 6.175, H1 - 0.02, H1, 6.148, 10.435, 'paint', '@wallup', { skip: [2, 3] });
    const L = (a, b, c, d, m, t) => slab(a, b, H1 - 0.02, H1, c, d, m, t, { skip: [3] });
    L(-0.075, 1.326, 1.453, 2.626, 'laminate', LAM); L(-0.075, 6.175, 2.626, 6.148, 'laminate', LAM); L(-0.075, 4.419, 6.148, 7.25, 'laminate', LAM); L(-0.075, 4.229, 7.25, 10.435, 'laminate', LAM); L(-0.075, 4.153, 10.435, 13.44, 'laminate', LAM);
    L(1.326, 3.05, 0, 2.626, 'tileBf', '#a9b0aa'); L(3.05, 4.779, 0, 2.626, 'tileBf', '#b9b2a6'); L(4.153, 6.175, 10.435, 13.44, 'tileBf', '#a59d92');
    slab(-0.075, 1.326, H1 - 0.02, H1 + 0.02, 0.568, 1.453, 'paint', '#d8d4ca'); // ledge over the yard
  });
  // walkable surfaces (thin solids the walker stands on)
  const deck = (x0, x1, z0, z1, y, f = 0) => solids.push({ b: [x0, y - 0.25, z0, x1, y, z1], f, deck: 1 });
  deck(-0.1, 6.2, 1.453, 13.44, 0); deck(2.07, 4.78, 0, 1.6, 0);
  deck(1.326, 4.78, 0, 2.6, H1, 1); deck(-0.1, 1.4, 1.453, 2.6, H1, 1); deck(-0.1, 6.2, 2.5, 6.148, H1, 1); deck(-0.1, 4.419, 6.148, 7.25, H1, 1); deck(-0.1, 4.229, 7.2, 10.435, H1, 1); deck(-0.1, 6.2, 10.435, 13.44, H1, 1);

  // upstairs ceiling and roof
  set({ layer: 'ceil', f: 1 }, () => { slab(-0.075, 6.175, CEIL1, CEIL1 + 0.12, 2.551, 13.44, 'paint', '#f6f3ec'); slab(1.326, 4.779, CEIL1, CEIL1 + 0.12, 0, 2.551, 'paint', '#f6f3ec'); slab(-0.075, 1.326, CEIL1, CEIL1 + 0.12, 1.453, 2.551, 'paint', '#f6f3ec'); });
  set({ layer: 'roof', f: 1, d: 0.3 }, () => {
    const t = CEIL1 + 0.12, P = (a, b, c, d, h = 0.75) => slab(a, b, t, t + h, c, d, 'paint', EXT);
    P(-0.075, 0.05, 1.453, 13.44); P(6.05, 6.175, 2.551, 13.44); P(0.05, 6.05, 13.3, 13.44, 0.95); P(1.326, 4.779, 0, 0.14); P(1.326, 1.45, 0.14, 1.453); P(4.655, 4.779, 0.14, 2.551); P(0.05, 1.326, 1.453, 1.59); P(4.779, 6.05, 2.551, 2.69);
    slab(-0.1, 6.2, t + 0.95, t + 1.0, 13.24, 13.5, 'metal', BRONZE);
    const g = K.prismX([[2.6, t + 0.25], [13.3, t + 0.6], [13.3, t + 0.66], [2.6, t + 0.31]], 6.0); g.translate(0.05, 0, 0); put(g, 'metal', '#8d918f');
    for (let i = 0; i < 15; i++) { const q = K.prismX([[2.6, t + 0.31], [13.3, t + 0.66], [13.3, t + 0.69], [2.6, t + 0.34]], 0.03); q.translate(0.2 + i * 0.4, 0, 0); put(q, 'metal', '#8d918f'); }
    slab(1.45, 4.655, t, t + 0.3, 0.14, 2.6, 'metal', '#8d918f');
  });

  // ------------------------------------------------------------ stairs: 3 risers, landing, 13 risers, landing, 3 risers
  set({ layer: 'floor', f: 0 }, () => {
    const Z0 = 10.312, GO = 0.2552, X0 = 4.925, TT = 0.03, tread = (x0, x1, z0, z1, y, ax) => slab(x0, x1, y - TT, y, z0, z1, 'laminate', '@stair', { r: 0.006, grain: ax === 'x' });
    const block = (x0, x1, y0, y1, z0, z1) => slab(x0, x1, y0, y1, z0, z1, 'paint', '@wall');
    const step = (x0, x1, z0, z1, y, lo) => solids.push({ b: [x0, lo, z0, x1, y, z1], f: 0, deck: 1 });
    block(4.414, 4.669, 0, RISE - TT, Z0, 11.41); tread(4.39, 4.669, Z0 - 0.0, 11.41, RISE, 'z'); step(4.414, 4.669, Z0, 11.41, RISE, 0);
    block(4.669, X0, 0, 2 * RISE - TT, Z0, 11.41); tread(4.645, X0, Z0, 11.41, 2 * RISE, 'z'); step(4.669, X0, Z0, 11.41, 2 * RISE, 0);
    block(X0, XR, 0, 3 * RISE - TT, Z0, 11.41); tread(X0 - 0.024, XR, Z0, 11.41, 3 * RISE, 'x'); step(X0, XR, Z0, 11.41, 3 * RISE, 0);
    const pts = [[Z0, 3 * RISE - TT]];
    for (let i = 0; i < 12; i++) {
      const z = Z0 - i * GO, y = (4 + i) * RISE; pts.push([z, y - TT], [z - GO, y - TT]);
      tread(X0 - 0.02, XR, z - GO, z + 0.024, y, 'x'); step(X0 - 0.02, XR, z - GO, z, y, y - 0.35);
    }
    const y2 = 16 * RISE; pts.push([7.25, y2 - 0.16], [7.25, y2 - 0.32], [Z0 - 0.12, 3 * RISE - 0.2], [Z0 - 0.12, 0], [Z0, 0]);
    const flight = K.prismX(pts, XR - X0); flight.translate(X0, 0, 0); put(flight, 'paint', '@wall');
    block(X0, XR, y2 - 0.32, y2 - TT, 6.148, 7.25); tread(X0, XR, 6.148, 7.274, y2, 'x'); step(X0, XR, 6.148, 7.25, y2, y2 - 0.3);
    block(4.669, X0, y2 - 0.3, y2 + RISE - TT, 6.148, 7.25); tread(4.669, X0 + 0.024, 6.148, 7.094, y2 + RISE, 'z'); step(4.669, X0, 6.148, 7.25, y2 + RISE, y2 - 0.3);
    block(4.419, 4.669, y2 - 0.3, y2 + 2 * RISE - TT, 6.148, 7.25); tread(4.419, 4.693, 6.148, 7.094, y2 + 2 * RISE, 'z'); step(4.419, 4.669, 6.148, 7.25, y2 + 2 * RISE, y2 - 0.3);
    // balustrade on the open side
    const xr = 4.87, base = z => (3 * RISE) + ((Z0 - z) / GO) * RISE, zEnd = 7.3;
    rod([xr, base(Z0) + 1.0, Z0], [xr, base(zEnd) + 1.0, zEnd], 0.024, 'wood', OAK, { lm: 'box' });
    box(0.045, 1.42, 0.045, xr, 0.12, Z0 + 0.02, 'metal', BLACK);
    for (let i = 0; i < 23; i++) { const z = Z0 - 0.1 - i * 0.128, y = (4 + Math.floor((Z0 - z) / GO)) * RISE; box(0.012, base(z) + 0.98 - y + 0.05, 0.012, xr, y - 0.05, z, 'metal', BLACK, { lm: 'dot' }); }
    for (let i = 0; i < 12; i++) { const z = Z0 - i * GO; solids.push({ b: [xr - 0.03, (3 + i) * RISE - 0.3, z - GO, xr + 0.03, (4 + i) * RISE + 1, z], f: 0, rail: 1 }); }
  });

  // skirting: axis, fixed coordinate, from, to, facing
  const skirt = (f, runs) => set({ layer: 'floor', f }, () => runs.forEach(([ax, c, a, b, s]) => { const y = f * H1, t = 0.012 * s; ax === 'x' ? slab(a, b, y, y + 0.09, Math.min(c, c + t), Math.max(c, c + t), 'lac', WHITE, { lm: 'box' }) : slab(Math.min(c, c + t), Math.max(c, c + t), y, y + 0.09, a, b, 'lac', WHITE); }));
  skirt(0, [['z', XL, 6.2, 13.29, 1], ['x', 13.29, XL, 1.03, -1], ['x', 13.29, 3.374, 4.227, -1], ['x', 13.29, 5.3, XR, -1], ['z', XR, 11.56, 13.29, -1], ['x', 11.56, 4.073, XR, 1], ['z', 4.073, 11.41, 11.56, -1], ['x', 11.41, 4.073, 4.414, -1], ['x', 6.147, 2.974, XR, 1], ['z', XR, 6.147, 9.6, -1], ['z', 2.974, 5.885, 6.147, -1], ['x', 1.604, XL, 1.054, 1],
    ['z', 3.126, 2.702, 4.915, 1], ['z', 3.126, 5.885, 5.996, 1], ['x', 5.996, 3.126, XR, -1], ['z', XR, 2.702, 5.996, -1], ['x', 2.702, 4.48, XR, 1], ['x', 2.702, 3.126, 3.46, 1]]);
  skirt(1, [['z', XL, 1.604, 5.991, 1], ['x', 1.604, XL, 1.326, 1], ['z', 1.326, 1.604, 2.702, -1], ['x', 2.702, 1.326, 1.56, 1], ['x', 2.702, 2.4, 2.979, 1], ['z', 2.979, 2.702, 5.991, -1], ['x', 5.991, XL, 2.01, -1], ['z', 3.126, 2.702, 5.991, 1], ['x', 2.702, 3.126, 3.706, 1], ['x', 2.702, 4.55, XR, 1], ['z', XR, 2.702, 5.991, -1], ['x', 5.991, 4.09, XR, -1],
    ['x', 6.148, XL, 2.01, 1], ['x', 6.148, 2.94, 3.157, 1], ['x', 6.148, 4.09, 4.419, 1], ['z', XL, 6.148, 8.552, 1], ['x', 8.552, XL, 3.1, -1], ['x', 8.552, 4.033, 4.078, -1], ['z', 4.078, 7.094, 8.552, -1],
    ['z', XL, 8.703, 13.29, 1], ['x', 8.703, XL, 3.1, 1], ['z', 4.078, 8.703, 12.38, -1], ['z', 4.078, 13.205, 13.29, -1], ['x', 13.29, XL, 4.078, -1]]);

  // ------------------------------------------------------------ windows and doors
  // axis 'x' = wall runs along x at z = c
  function frame(ax, c, a, b, y0, y1, f, panes, o = {}) {
    const y = f * H1, t = 0.045, L = b - a; set({ layer: 'shell', f }, () => at(ax === 'x' ? (a + b) / 2 : c, y, ax === 'x' ? c : (a + b) / 2, ax === 'x' ? 0 : PI / 2, () => {
      const F = (w, h, x, yy, d = 0.07) => box(w, h, d, x, yy, 0, 'metal', BRONZE, { d: 0.7 });
      F(L, t, 0, y1 - t); F(L, t, 0, y0); F(t, y1 - y0 - 2 * t, -L / 2 + t / 2, y0 + t); F(t, y1 - y0 - 2 * t, L / 2 - t / 2, y0 + t);
      for (let i = 1; i < panes; i++) F(t, y1 - y0 - 2 * t, -L / 2 + (L * i) / panes, y0 + t, 0.055);
      card(L - 2 * t, y1 - y0 - 2 * t, 0, y0 + t, 0, o.frost ? 'sheer' : 'glass', o.frost ? '#eef3f1' : '#dfeeea', { thin: 1, lm: 'dot' });
      if (!o.door) { box(L + 0.06, 0.025, 0.12, 0, y0 - 0.024, (o.inside || 1) * 0.055, 'stone', '#e9e4da', { r: 0.004 }); solid(-L / 2, L / 2, -0.03, 0.03, y0, y1); } else solid(-L / 2, L / 2, -0.04, 0.04, 0, y1);
    }));
  }
  frame('x', 13.365, 1.07, 3.334, 0, 2.4, 0, 3, { door: 1 });
  frame('x', 1.528, 0.13, 0.975, 1.05, 2.25, 0, 2);
  frame('z', 4.698, 0.743, 1.358, 1.35, 2.25, 0, 1, { frost: 1, inside: -1 });
  frame('x', 2.626, 4.87, 5.97, 0.9, 2.25, 0, 2);
  frame('x', 0.075, 1.79, 2.38, 1.35, 2.25, 1, 1, { frost: 1 }); frame('x', 0.075, 3.737, 4.324, 1.35, 2.25, 1, 1, { frost: 1 });
  frame('x', 1.528, 0.13, 1.27, 0.95, 2.25, 1, 2); frame('x', 2.626, 4.85, 5.97, 0.9, 2.25, 1, 2);
  frame('x', 13.365, 1.08, 3.34, 0.55, 2.35, 1, 3, { inside: -1 }); frame('x', 13.365, 4.987, 5.7, 1.35, 2.25, 1, 1, { frost: 1, inside: -1 });

  DOORS.forEach((D, i) => {
    const alongX = D.c[0] !== 0, y = D.f * H1, [hx, hz] = D.at, ex = hx + D.c[0] * D.w, ez = hz + D.c[1] * D.w, tint = D.main ? WALNUT : LIGHTOAK;
    const wl = WALLS.find(w => w.f === D.f && w.o && (alongX ? hz > w.r[2] - 0.05 && hz < w.r[3] + 0.05 && w.r[1] - w.r[0] > 1 : hx > w.r[0] - 0.05 && hx < w.r[1] + 0.05 && w.r[3] - w.r[2] > 1) && w.o.some(o => (alongX ? Math.min(hx, ex) > o[0] - 0.05 && Math.max(hx, ex) < o[1] + 0.05 : Math.min(hz, ez) > o[0] - 0.05 && Math.max(hz, ez) < o[1] + 0.05)));
    const op = wl.o.find(o => (alongX ? Math.min(hx, ex) > o[0] - 0.05 && Math.max(hx, ex) < o[1] + 0.05 : Math.min(hz, ez) > o[0] - 0.05 && Math.max(hz, ez) < o[1] + 0.05));
    const c0 = alongX ? wl.r[2] : wl.r[0], c1 = alongX ? wl.r[3] : wl.r[1], ft = D.main ? '#6d4a32' : WHITE;
    set({ layer: 'shell', f: D.f }, () => { // frame and architrave
      const J = (a, b, y0, y1, p) => (alongX ? slab(a, b, y0, y1, c0 - p, c1 + p, D.main ? 'wood' : 'lac', ft) : slab(c0 - p, c1 + p, y0, y1, a, b, D.main ? 'wood' : 'lac', ft));
      J(op[0], op[0] + 0.015, y, y + op[3], 0.012); J(op[1] - 0.015, op[1], y, y + op[3], 0.012); J(op[0] + 0.015, op[1] - 0.015, y + op[3] - 0.018, y + op[3], 0.012);
      for (const [q, s] of [[c0, -1], [c1, 1]]) { const A = (a, b, y0, y1) => { const u = q + s * 0.012, l = Math.min(q, u), h = Math.max(q, u); alongX ? slab(a, b, y0, y1, l, h, D.main ? 'wood' : 'lac', ft) : slab(l, h, y0, y1, a, b, D.main ? 'wood' : 'lac', ft); }; A(op[0] - 0.05, op[0], y, y + op[3] + 0.05); A(op[1], op[1] + 0.05, y, y + op[3] + 0.05); A(op[0], op[1], y + op[3], y + op[3] + 0.05); }
    });
    set({ layer: 'shell', f: D.f, dyn: 'door' + i, open: 1 }, () => at(hx, y + 0.008, hz, Math.atan2(-D.c[1], D.c[0]), () => {
      box(D.w - 0.014, D.h - 0.016, 0.04, D.w / 2, 0, 0, 'wood', tint, { r: 0.003 });
      if (D.main) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(D.w - 0.16, 0.012, 0.006, D.w / 2, 0.35 + k * 0.4, s * 0.021, 'metal', BRASS, { lm: 'dot' });
      for (const s of [-1, 1]) { const g = s * 0.02; if (D.main) { box(0.022, 0.9, 0.022, D.w - 0.09, 0.7, s * 0.07, 'metal', BLACK, { lm: 'dot' }); box(0.02, 0.02, 0.05, D.w - 0.09, 0.8, s * 0.045, 'metal', BLACK, { lm: 'dot' }); box(0.02, 0.02, 0.05, D.w - 0.09, 1.48, s * 0.045, 'metal', BLACK, { lm: 'dot' }); } else { box(0.05, 0.05, 0.008, D.w - 0.07, 0.985, g + s * 0.004, 'metal', BLACK, { lm: 'dot' }); box(0.13, 0.018, 0.016, D.w - 0.115, 1.0, g + s * 0.045, 'metal', BLACK, { lm: 'dot', r: 0.006 }); box(0.018, 0.018, 0.045, D.w - 0.06, 1.0, g + s * 0.022, 'metal', BLACK, { lm: 'dot' }); } }
    }));
    const a0 = Math.atan2(-D.c[1], D.c[0]), a1 = Math.atan2(-D.o[1], D.o[0]); let da = a1 - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    doors.push({ dyn: 'door' + i, id: D.id, f: D.f, pivot: [hx, y, hz], swing: da * 0.97, mid: [(hx + ex) / 2, y + 1, (hz + ez) / 2] });
  });

  // ------------------------------------------------------------ fittings shared by rooms
  const downlight = (f, x, z, p = 5, tint = [1, 0.87, 0.71]) => { const y = f ? CEIL1 : CEIL0; set({ layer: 'ceil', f }, () => { cyl(0.05, 0.006, x, y - 0.006, z, 'lac', '#ffffff', { n: 20, lm: 'dot' }); cyl(0.038, 0.004, x, y - 0.0095, z, 'glow', '#ffe2b8', { n: 16, lm: 'dot', open: 0, noocc: 1 }); }); lights.push({ p: [x, y - 0.03, z], d: [0, -1, 0], c: tint, I: p, r: 0.05, k: 2.2 }); };
  const fan = (f, x, z, span = 1.3, tint = WALNUT) => {
    const y = f ? CEIL1 : CEIL0, id = 'fan' + fans.length;
    set({ layer: 'ceil', f }, () => { cyl(0.07, 0.05, x, y - 0.05, z, 'metal', BLACK); cyl(0.012, 0.24, x, y - 0.28, z, 'metal', BLACK, { lm: 'dot' }); cyl(0.09, 0.09, x, y - 0.37, z, 'metal', BLACK, { top: 0.075 }); });
    set({ layer: 'ceil', f, dyn: id, noocc: 1 }, () => { for (let i = 0; i < 3; i++) at(x, y - 0.36, z, (i * 2 * PI) / 3, () => { const g = K.rbox(0.13, 0.012, span / 2 - 0.1, 0.005); g.rotateZ(0.2); g.translate(0, 0, span / 4 + 0.1); put(g, 'wood', tint, { d: 0.6, grain: 1 }); }); cyl(0.08, 0.03, x, y - 0.4, z, 'metal', BLACK, { top: 0.09 }); });
    fans.push({ dyn: id, pivot: [x, y, z], f });
  };
  const aircon = (f, x, y, z, ry) => set({ layer: 'high', f }, () => at(x, f * H1 + y, z, ry, () => { box(0.82, 0.28, 0.19, 0, 0, 0.095, 'lac', '#fbfaf7', { r: 0.03, s: 2 }); box(0.7, 0.012, 0.05, 0, 0.015, 0.165, 'lac', '#c9c9c4'); }));
  const picture = (mat, w, h, x, y, z, ry, frameTint = OAK) => set({ layer: 'high' }, () => at(x, y, z, ry, () => { const t = 0.022; box(w + 2 * t, t, 0.028, 0, -t, 0.014, 'wood', frameTint); box(w + 2 * t, t, 0.028, 0, h, 0.014, 'wood', frameTint); box(t, h, 0.028, -w / 2 - t / 2, 0, 0.014, 'wood', frameTint); box(t, h, 0.028, w / 2 + t / 2, 0, 0.014, 'wood', frameTint); card(w, h, 0, 0, 0.012, mat, '#ffffff', { fit: 1 }); }));
  // a photo in a standing frame, leaning on its strut; w and h are the picture with its white border
  const photo = (i, w, h, x, y, z, ry, tint = OAK, mat = 'wood') => at(x, y + 0.002, z, ry, () => at(0, 0, 0, 0, () => { const t = 0.013; box(w + 2 * t, h + 2 * t, 0.013, 0, 0, 0, mat, tint, { r: 0.003 }); card(w, h, 0, t, 0.0074, 'matte', '#f8f5ee'); card(w - 0.026, h - 0.026, 0, t + 0.013, 0.0082, 'photo' + i, '#ffffff', { fit: 1 }); at(0, h * 0.7, -0.006, 0, () => box(0.022, h * 0.72, 0.004, 0, -h * 0.72, 0, 'matte', '#3a3835', { lm: 'dot' }), 0.42); }, -0.2));
  const books = (len, y, z, seed, tall = 0.23) => { const q = rng(seed), pal = S.books || ['#b8623f', '#e6dcc8', '#34495f', '#8d9c84', '#c9923f', '#5a4636', '#d6c3a5', '#6f8794', '#f0ebe0']; let x = -len / 2; while (x < len / 2 - 0.04) { const w = 0.018 + q() * 0.028, h = tall * (0.72 + q() * 0.28); box(w - 0.002, h, 0.13 + q() * 0.04, x + w / 2, y, z, 'matte', pal[(q() * pal.length) | 0], { lm: 'dot' }); x += w; if (q() < 0.06) x += 0.05; } };
  const vase = (x, y, z, h, tint, mat = 'ceramic') => turned([[0.001, 0], [0.32 * h, 0], [0.42 * h, 0.25 * h], [0.4 * h, 0.5 * h], [0.2 * h, 0.8 * h], [0.17 * h, 0.9 * h], [0.2 * h, h], [0.17 * h, h], [0.14 * h, 0.88 * h]], x, y, z, mat, tint, { n: 20 });
  const stems = (x, y, z, n, h, seed, tint = '#7f9468', lw = 0.045) => { const q = rng(seed); for (let i = 0; i < n; i++) { const a = q() * 6.28, r = 0.1 + q() * 0.16, H = h * (0.7 + q() * 0.4), tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; rod([x, y, z], [tx, y + H, tz], 0.003, 'leaf', '#6b7350', { lm: 'dot', n: 5 }); for (let j = 0; j < 7; j++) { const t = 0.35 + 0.65 * (j / 6); at(x + (tx - x) * t, y + H * t, z + (tz - z) * t, q() * 6.28, () => put(K.leaf(0.07 + q() * 0.05, lw, 0.6, 3), 'leaf', tint, { lm: 'dot', noocc: 1 }), -0.5 + q() * 0.5); } } };
  const pot = (r, h, tint) => { turned([[0.001, 0], [r * 0.72, 0], [r, h], [r * 0.9, h], [r * 0.86, h * 0.86], [0.001, h * 0.86]], 0, 0, 0, 'matte', tint, { n: 24 }); };
  // big-leaf indoor plant
  const plant = (x, y, z, h, o = {}) => at(x, y, z, o.ry || 0, () => { const inside = (px, pz) => !o.b || (x + px > o.b[0] && x + px < o.b[1] && z + pz > o.b[2] && z + pz < o.b[3]);
    const q = rng(o.seed || 3), pr = o.pr || 0.17, ph = o.ph || 0.3; pot(pr, ph, o.pot || '#d9cdbb'); cyl(pr * 0.84, 0.01, 0, ph * 0.86, 0, 'matte', '#4a3a2c', { lm: 'dot' });
    if (o.kind === 'palm') for (let i = 0; i < 11; i++) { const a = i * 2.4, t = h * (0.75 + q() * 0.3), sp = 0.25 + q() * 0.35, P = u => [Math.cos(a) * sp * u * u, ph * 0.86 + (t - ph) * (1 - (1 - u) ** 1.7) - 0.12 * u ** 4, Math.sin(a) * sp * u * u]; tube([0, 0.35, 0.7, 1].map(P), 0.006, 'leaf', '#6f7d4b', { seg: 8, n: 5 }); for (let j = 0; j < 13; j++) for (const s of [-1, 1]) { const u = 0.4 + (0.6 * j) / 12, p = P(u), al = -a + PI / 2 + s * 1.05, tip = 0.3 * (1.1 - 0.5 * u); if (!inside(p[0] + Math.sin(al) * tip, p[2] + Math.cos(al) * tip)) { q(); continue; } at(...p, -a + PI / 2 + s * 1.05, () => put(K.leaf(0.3 * (1.1 - 0.5 * u), 0.032, 1.0, 3), 'leaf', q() < 0.5 ? '#6d8a4c' : '#5c7a44', { lm: 'dot', noocc: 1 }), 0.15); } }
    else { const trunk = [[0, ph * 0.8, 0], [0.03, h * 0.4, 0.01], [-0.02, h * 0.68, 0.03], [0.01, h * 0.86, 0]]; tube(trunk, 0.013, 'wood', '#8a6f55'); const n = o.n || 34; for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.4 + q() * 0.4, H = h * (0.36 + 0.6 * t), L = (o.leaf || 0.3) * (1.05 - 0.45 * t) * (0.8 + q() * 0.4), off = 0.02 + 0.05 * q(); if (!inside(Math.cos(a) * L * 0.9, Math.sin(a) * L * 0.9)) { q(); q(); q(); continue; } at(Math.cos(a) * off, H, Math.sin(a) * off, PI / 2 - a, () => put(K.leaf(L, L * 0.62, 0.9 + q() * 0.6, 5), 'leaf', ['#5d7c48', '#4e6f40', '#6f8d55'][(q() * 3) | 0], { lm: 'dot', noocc: 1 }), -0.75 + 0.5 * (1 - t) + q() * 0.25); } }
    if (!o.free) solid(-pr, pr, -pr, pr, 0, 0.6, { soft: 1 });
  });
  const tablelamp = (x, y, z, o = {}) => { const h = o.h || 0.42; turned([[0.001, 0], [0.07, 0], [0.075, 0.02], [0.03, 0.05], [0.055, 0.13], [0.05, 0.19], [0.012, 0.24], [0.012, h - 0.12]], x, y, z, 'ceramic', o.tint || '#d9cdbb', { n: 20 }); const g = new THREE.CylinderGeometry(0.1, 0.14, 0.18, 28, 1, true); g.translate(x, y + h - 0.09, z); put(g, 'glow', '#fff0d6', { shade: 1, noocc: 1, lm: 'dot', two: 1 }); lamp(x, y + h - 0.09, z, { c: [1, 0.8, 0.58], I: o.I || 1.1, r: 0.05, omni: 0.42 }); };
  const switchplate = (x, y, z, ry) => at(x, y, z, ry, () => box(0.085, 0.085, 0.008, 0, 0, 0.004, 'lac', '#ffffff', { lm: 'dot' }));
  const rug = (mat, w, d, x, y, z, tint = '#ffffff') => { const g = K.rbox(w, 0.014, d, 0.006); g.translate(x, y + 0.007, z); put(g, mat, tint, { fit: 1, skip: [3] }); };

  function sofa(w, d, tint, o = {}) { // front faces +z
    const fab = o.mat || 'fabric', arm = 0.16, sh = 0.42, n = o.n || 3, iw = w - 2 * arm;
    cush(w - 0.06, 0.2, d - 0.04, 0, 0.1, 0, fab, tint, { r: 0.04, crown: 0, k: 3 });
    for (const s of [-1, 1]) cush(arm, 0.5, d, s * (w / 2 - arm / 2), 0.1, 0, fab, tint, { r: 0.055, crown: 0.01, k: 3 });
    cush(iw + 0.02, 0.62, 0.17, 0, 0.18, -d / 2 + 0.085, fab, tint, { r: 0.05, crown: 0.01, k: 3 });
    for (let i = 0; i < n; i++) { const cw = iw / n, x = -iw / 2 + cw * (i + 0.5); cush(cw - 0.008, 0.17, d - 0.2, x, sh - 0.13, 0.09, fab, tint, { r: 0.045, crown: 0.022, k: 5, wr: 0.0015, seed: i + 2 }); at(x, sh + 0.02, -d / 2 + 0.225, 0, () => cush(cw - 0.012, 0.4, 0.2, 0, 0, 0, fab, tint, { r: 0.065, crown: 0, k: 5, wr: 0.003, seed: i + 5 }), -0.16); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.018, 0.1, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.09), 'wood', WALNUT, { lm: 'dot' });
    (o.pillows || []).forEach(([x, t, s = 0.42, ry = 0], i) => at(x, sh + 0.05 + s / 2, -d / 2 + 0.36, ry, () => put(K.pillow(s, s, 0.15), 'weave', t, {}), PI / 2 - 0.32));
    solid(-w / 2, w / 2, -d / 2, d / 2, 0, 0.8);
  }

  function bed(w, l, o = {}) { // head at -z, foot at +z, centred on x; l includes the headboard
    const c = o.cover || LINEN, z0 = -l / 2;
    if (o.wood) { box(w + 0.06, 0.95, 0.05, 0, 0, z0 + 0.025, 'wood', o.wood, { r: 0.01 }); box(w + 0.04, 0.2, l - 0.05, 0, 0.12, 0.025, 'wood', o.wood, { r: 0.012 }); }
    else { const t = o.head || OAT, n = o.ch || 6; for (let i = 0; i < n; i++) cush((w + 0.1) / n - 0.004, o.hh || 0.85, 0.09, -(w + 0.1) / 2 + ((w + 0.1) / n) * (i + 0.5), 0.25, z0 + 0.05, 'fabric', t, { r: 0.04, crown: 0, k: 2 }); cush(w + 0.04, 0.24, l - 0.05, 0, 0.09, 0.025, 'fabric', t, { r: 0.035, crown: 0, k: 3 }); }
    cush(w - 0.02, 0.24, l - 0.13, 0, 0.3, 0.04, 'fabric', '#f7f4ee', { r: 0.05, crown: 0.005, k: 4 });
    const dl = l - 0.72; cush(w + 0.09, 0.27, dl, 0, 0.33, l / 2 - dl / 2 + 0.03, 'fabric', c, { r: 0.055, crown: 0.022, k: 14, wr: 0.007, seed: o.seed || 4 });
    cush(w + 0.11, 0.075, 0.5, 0, 0.592, l / 2 - dl + 0.06, 'fabric', o.fold || '#f7f4ee', { r: 0.036, crown: 0.024, k: 10, wr: 0.004, seed: 9 });
    const pw = (w - 0.12) / 2; for (const s of [-1, 1]) { at(s * (pw / 2 + 0.02), 0.63, z0 + 0.32, s * 0.04, () => put(K.pillow(pw, 0.44, 0.19, 10), 'fabric', '#faf8f3'), 0.32); if (!o.single) at(s * (pw / 2 + 0.01), 0.7, z0 + 0.42, -s * 0.03, () => put(K.pillow(pw * 0.96, 0.42, 0.17, 10), 'fabric', o.slip || c), 0.62); }
    (o.cushions || []).forEach(([x, t, s = 0.4]) => at(x, 0.78, z0 + 0.6, 0.05, () => put(K.pillow(s * 1.25, s * 0.85, 0.14), 'weave', t), 0.85));
    if (o.throw) cush(w + 0.14, 0.33, 0.5, 0, 0.3, l / 2 - 0.42, 'weave', o.throw, { r: 0.05, crown: 0.02, k: 10, wr: 0.004, seed: 12 });
    solid(-w / 2 - 0.05, w / 2 + 0.05, -l / 2, l / 2, 0, 0.62);
  }

  function nightstand(o = {}) { const t = o.tint || OAK; box(0.44, 0.36, 0.42, 0, 0.14, 0, 'wood', t, { r: 0.012 }); box(0.4, 0.145, 0.018, 0, 0.165, 0.212, 'wood', t, { r: 0.004 }); box(0.4, 0.145, 0.018, 0, 0.325, 0.212, 'wood', t, { r: 0.004 }); for (const y of [0.23, 0.39]) box(0.1, 0.01, 0.014, 0, y, 0.226, 'metal', BRASS, { lm: 'dot' }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.014, 0.14, a * 0.18, 0, b * 0.16, 'metal', BRASS, { lm: 'dot', n: 10 }); if (o.lamp !== 0) tablelamp(0, 0.5, -0.04, { tint: o.lampTint, I: o.I }); if (o.book) { box(0.13, 0.025, 0.19, 0.13, 0.5, 0.09, 'matte', TERRA, { lm: 'dot' }); box(0.12, 0.02, 0.17, 0.125, 0.525, 0.09, 'matte', '#e6dcc8', { lm: 'dot' }); photo(o.shot ?? 0, 0.125, 0.1, -0.13, 0.5, 0.13, 0.35, BLACK, 'matte'); } solid(-0.22, 0.22, -0.21, 0.22, 0, 0.5); }

  const tallCap = (x0, x1, z0, z1, h, tint) => { const a = wpos(x0, 0, z0), b = wpos(x1, 0, z1); caps.push({ f: ctx.f, r: [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])], y0: a[1], y1: a[1] + h, tint: tone(tint) }); };
  const wardrobe = (w, d, h, n, tint, o = {}) => set({ layer: 'tall' }, () => { // doors on +z
    tallCap(-w / 2, w / 2, -d / 2, d / 2, h, o.door || tint); box(w, h, d - 0.022, 0, 0, -0.011, 'lac', tint, { r: 0.004 }); const pw = w / n;
    for (let i = 0; i < n; i++) { const x = -w / 2 + pw * (i + 0.5); box(pw - 0.006, h - 0.09, 0.02, x, 0.07, d / 2 - 0.01, o.mat || 'lac', o.door || tint, { r: 0.003 }); if (o.slats) { const k = Math.floor(pw / 0.045); for (let j = 0; j < k; j++) box(0.02, h - 0.11, 0.012, x - pw / 2 + 0.03 + j * ((pw - 0.06) / (k - 1)), 0.08, d / 2 + 0.006, 'wood', o.slats, { lm: 'box', d: 0.5 }); } box(0.014, 0.5, 0.024, x + (i % 2 ? -1 : 1) * (pw / 2 - 0.045), 0.95, d / 2 + 0.02, 'metal', o.pull || BLACK, { lm: 'dot', r: 0.004 }); }
    solid(-w / 2, w / 2, -d / 2, d / 2, 0, h);
  });

  function chair(tint, seat) { // wooden dining chair, faces +z
    for (const s of [-1, 1]) { rod([s * 0.2, 0, 0.2], [s * 0.185, 0.44, 0.185], 0.014, 'wood', tint, { r2: 0.018 }); rod([s * 0.2, 0, -0.22], [s * 0.19, 0.44, -0.19], 0.014, 'wood', tint, { r2: 0.018 }); rod([s * 0.19, 0.44, -0.19], [s * 0.2, 0.78, -0.25], 0.018, 'wood', tint, { r2: 0.013 }); rod([s * 0.19, 0.25, -0.2], [s * 0.19, 0.25, 0.19], 0.009, 'wood', tint, { lm: 'dot' }); }
    box(0.43, 0.04, 0.42, 0, 0.405, 0, 'wood', tint, { r: 0.012 }); cush(0.41, 0.045, 0.4, 0, 0.44, 0, 'weave', seat, { r: 0.02, crown: 0.01, k: 4 });
    const b = [], n = 10; for (let i = 0; i <= n; i++) { const a = -0.23 + (0.46 * i) / n; b.push([a, 0.76, -0.25 - 0.045 * (1 - (a / 0.23) ** 2)]); }
    tube(b, 0.024, 'wood', tint, { seg: 16, lm: 'uv' }); for (const a of [-0.07, 0, 0.07]) rod([a, 0.44, -0.18], [a * 1.1, 0.75, -0.285], 0.008, 'wood', tint, { lm: 'dot' });
  }
  const curtain = (w, h, x, y, z, ry, mat, tint, folds, amp = 0.045) => at(x, y, z, ry, () => put(K.pleats(w, h, folds, amp), mat, tint, { lm: 'uv', noocc: mat === 'sheer' ? 1 : 0, thin: 1 }));
  const rail = (len, x, y, z, ry) => set({ layer: 'high' }, () => at(x, y, z, ry, () => { rod([-len / 2, 0, 0], [len / 2, 0, 0], 0.012, 'metal', BLACK, { lm: 'dot' }); for (const s of [-1, 1]) ball(0.02, (s * len) / 2, 0, 0, 'metal', BLACK, { lm: 'dot', n: 10 }); }));

  // ------------------------------------------------------------ bathroom kit
  function tiled(f, x0, x1, z0, z1, tint, gaps, accent) { // gaps: side n/s/w/e -> openings
    const y = f * H1, top = f ? CEIL1 : CEIL0, t = 0.01; set({ layer: 'shell', f }, () => {
      for (const s of 'nswe') { const ax = s === 'n' || s === 's', a0 = ax ? x0 : z0 + t, a1 = ax ? x1 : z1 - t, tt = accent && accent[0] === s ? accent[1] : tint; const P = (a, b, l, h) => { if (b - a < 0.003 || h - l < 0.003) return; s === 'n' ? slab(a, b, l, h, z0, z0 + t, 'tileB', tt) : s === 's' ? slab(a, b, l, h, z1 - t, z1, 'tileB', tt) : s === 'w' ? slab(x0, x0 + t, l, h, a, b, 'tileB', tt) : slab(x1 - t, x1, l, h, a, b, 'tileB', tt); }; let c = a0; for (const [a, b, lo, hi] of gaps[s] || []) { P(c, a, y, top); if (lo) P(a, b, y, y + lo); P(a, b, y + hi, top); c = b; } P(c, a1, y, top); }
    });
  }
  const wc = () => { // back at -z
    box(0.36, 0.36, 0.17, 0, 0.42, 0.085, 'ceramic', '#fbfaf8', { r: 0.03, s: 2 }); box(0.37, 0.03, 0.18, 0, 0.78, 0.088, 'ceramic', '#fbfaf8', { r: 0.012 }); cyl(0.02, 0.008, 0, 0.81, 0.09, 'chrome', '#ffffff', { lm: 'dot' });
    const ring = (y, w, z0, z1) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * PI, s = Math.sin(a), c = Math.cos(a); return [(Math.sign(c) * Math.abs(c) ** 0.8 * w) / 2, y, (z0 + z1) / 2 + ((s > 0 ? s : Math.sign(s) * Math.abs(s) ** 0.6) * (z1 - z0)) / 2]; });
    put(K.loft([ring(0, 0.22, 0.05, 0.5), ring(0.12, 0.2, 0.05, 0.48), ring(0.28, 0.3, 0.05, 0.6), ring(0.38, 0.36, 0.05, 0.67), ring(0.39, 0.352, 0.055, 0.665)]), 'ceramic', '#fbfaf8'); put(K.loft([ring(0.396, 0.375, 0.14, 0.685), ring(0.418, 0.375, 0.14, 0.685), ring(0.43, 0.362, 0.147, 0.678), ring(0.433, 0.34, 0.158, 0.667)]), 'ceramic', '#ffffff'); solid(-0.19, 0.19, 0, 0.66, 0, 0.8);
  };
  const vanity = (w, tint, o = {}) => { // back at -z
    const d = o.d || 0.42; box(w, 0.34, d - 0.02, 0, 0.42, d / 2 - 0.01, 'wood', tint, { r: 0.006 }); box(w - 0.03, 0.15, 0.012, 0, 0.44, d - 0.014, 'wood', tint, { r: 0.003 }); box(w - 0.03, 0.15, 0.012, 0, 0.6, d - 0.014, 'wood', tint, { r: 0.003 }); box(w + 0.01, 0.025, d + 0.005, 0, 0.76, d / 2, 'stone', '#efebe2', { r: 0.005 });
    const g = 0.13; turned([[0.001, 0], [g * 0.9, 0], [g * 1.2, 0.03], [g * 1.32, 0.12], [g * 1.25, 0.12], [g * 1.15, 0.05], [g * 0.8, 0.012], [0.001, 0.012]], 0, 0.785, d / 2 + 0.02, 'ceramic', '#fbfaf8', { n: 28 });
    tube([[0, 0.785, 0.05], [0, 1.02, 0.05], [0, 1.07, 0.09], [0, 1.05, 0.17], [0, 1.02, 0.175]], 0.011, 'chrome', '#ffffff'); box(0.012, 0.012, 0.07, 0.02, 0.98, 0.07, 'chrome', '#ffffff', { lm: 'dot' });
    cyl(0.026, 0.13, w / 2 - 0.05, 0.785, 0.08, 'ceramic', o.soap || SAGE, { lm: 'box', n: 14 }); solid(-w / 2, w / 2, 0, d, 0, 0.9);
  };
  const bathmirror = (f, w, h, x, y, z, ry) => set({ layer: 'high' }, () => at(x, y, z, ry, () => { box(w + 0.02, h + 0.02, 0.014, 0, -0.01, 0.007, 'metal', BLACK); card(w, h, 0, 0, 0.0155, 'mirror', '#ffffff', { lm: 'dot', mir: mirrors.length }); mirrors.push({ p: wpos(0, h / 2, 0.0155), n: wdir(0, 0, 1), w, h, f }); }));
  const shower = (o = {}) => { // wall at -z
    box(0.05, 0.05, 0.03, 0, 0.98, 0.015, 'chrome', '#ffffff', { r: 0.008 }); rod([0, 1.0, 0.045], [0, 2.1, 0.045], 0.01, 'chrome', '#ffffff', { lm: 'dot' }); tube([[0, 2.1, 0.045], [0, 2.14, 0.08], [0, 2.14, 0.3]], 0.01, 'chrome', '#ffffff'); cyl(0.11, 0.012, 0, 2.115, 0.3, 'chrome', '#ffffff', { n: 28 }); box(0.16, 0.04, 0.05, 0, 0.98, 0.05, 'chrome', '#ffffff', { r: 0.015 });
    rod([0.06, 1.45, 0.07], [0.05, 1.62, 0.1], 0.012, 'chrome', '#ffffff', { lm: 'dot' }); tube([[0.05, 1.45, 0.07], [0.09, 1.1, 0.09], [0.06, 0.85, 0.08], [0.02, 0.96, 0.06]], 0.006, 'chrome', '#ffffff');
    if (o.heater) set({ layer: 'high' }, () => box(0.22, 0.36, 0.09, 0.34, 1.35, 0.045, 'lac', '#ffffff', { r: 0.025, s: 2 })); box(0.26, 0.012, 0.09, -0.32, 1.1, 0.045, 'metal', BLACK); cyl(0.027, 0.17, -0.38, 1.112, 0.045, 'matte', o.tint || TERRA, { n: 14 }); cyl(0.027, 0.15, -0.3, 1.112, 0.045, 'matte', '#efe8da', { n: 14 });
  };
  const towel = (tint, w = 0.42) => { rod([-w / 2 - 0.05, 0, 0.06], [w / 2 + 0.05, 0, 0.06], 0.008, 'metal', BLACK, { lm: 'dot' }); for (const s of [-1, 1]) box(0.014, 0.014, 0.06, s * (w / 2 + 0.04), -0.007, 0.03, 'metal', BLACK, { lm: 'dot' }); cush(w * 0.86, 0.52, 0.03, 0, -0.5, 0.072, 'weave', tint, { r: 0.012, crown: 0, k: 5, wr: 0.0015 }); };
  const screen = (x0, z0, x1, z1, y, f) => set({ layer: 'furn', f }, () => { const L = Math.hypot(x1 - x0, z1 - z0); at((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => { card(L, 1.95, 0, 0.03, 0, 'pane', '#dff0ea', { lm: 'dot', thin: 1 }); box(L, 0.03, 0.03, 0, 0, 0, 'metal', BLACK); box(0.03, 1.98, 0.03, -L / 2, 0, 0, 'metal', BLACK); solid(-L / 2, L / 2, -0.02, 0.02, 0, 2); }); });

  // ============================================================ ROOMS
  const G = 0, U = H1;

  // --- Living. Other styles bring their own furniture from sets.js
  const SET = makeSets({ THREE, K, PI, set, at, box, slab, cyl, ball, tube, rod, turned, cush, card, put, solid, lamp, lights, rug, plant, vase, stems, books, picture, photo, chair, BLACK, STEEL }, S);
  if (SET) SET.living(); else set({ layer: 'furn', f: 0 }, () => {
    rug('rugA', 2.26, 3.3, 1.94, G, 10.95);
    at(2.78, G, 11.0, -PI / 2, () => sofa(2.62, 0.86, '@sofa', { pillows: [[-0.95, TERRA, 0.44, 0.12], [-0.62, '#efe6d5', 0.38, -0.1], [0.96, SAGE, 0.44, -0.12]] }));
    at(2.95, 0, 10.05, 0, () => cush(0.5, 0.03, 0.55, -0.12, 0.62, -0.32, 'weave', '#cfa77d', { r: 0.012, crown: 0, k: 4, wr: 0.002 }));
    // coffee tables
    at(1.55, G, 11.0, 0, () => { box(0.62, 0.035, 1.2, 0, 0.33, 0, 'wood', OAK, { r: 0.015, s: 2, grain: 1 }); for (const a of [-1, 1]) box(0.5, 0.3, 0.04, 0, 0.014, a * 0.42, 'wood', OAK, { r: 0.008 }); box(0.56, 0.02, 0.8, 0, 0.12, 0, 'wood', OAK, { r: 0.005, grain: 1 }); box(0.26, 0.03, 0.34, 0.08, 0.365, 0.3, 'matte', '#e9e1d2'); box(0.22, 0.028, 0.3, 0.08, 0.395, 0.31, 'matte', TERRA); vase(-0.05, 0.365, -0.25, 0.24, '#f1ebdf'); stems(-0.05, 0.57, -0.25, 7, 0.38, 21); turned([[0.001, 0], [0.09, 0], [0.13, 0.05], [0.12, 0.05], [0.08, 0.012], [0.001, 0.012]], 0.12, 0.365, -0.02, 'wood', WALNUT); photo(2, 0.16, 0.12, -0.17, 0.365, 0.04, PI / 2 + 0.1, BLACK, 'matte'); solid(-0.31, 0.31, -0.6, 0.6, 0, 0.36); });
    // TV wall: slatted panel, floating console
    set({ layer: 'shell' }, () => { slab(XL, XL + 0.02, 0.0, CEIL0, 9.55, 12.4, 'wood', WALNUT, { d: 0.6 }); for (let i = 0; i < 57; i++) slab(XL + 0.02, XL + 0.042, 0.0, CEIL0, 9.56 + i * 0.05, 9.59 + i * 0.05, 'wood', '@feature', { d: 0.45, skip: [1, 2, 3] }); });
    at(XL + 0.045, G, 10.97, PI / 2, () => { box(2.6, 0.3, 0.38, 0, 0.18, 0.19, 'lac', '#f4f0e7', { r: 0.008 }); for (let i = 0; i < 4; i++) box(0.64, 0.27, 0.012, -0.975 + i * 0.65, 0.195, 0.386, 'lac', '#f4f0e7', { r: 0.003 }); box(2.62, 0.02, 0.4, 0, 0.48, 0.2, 'wood', OAK, { r: 0.004 }); box(1.24, 0.71, 0.03, 0, 0.74, 0.05, 'gloss', '#121314', { r: 0.006 }); box(0.5, 0.012, 0.2, 0, 0.5, 0.18, 'metal', BLACK); box(0.06, 0.26, 0.03, 0, 0.5, 0.08, 'metal', BLACK, { lm: 'dot' }); box(0.8, 0.07, 0.09, 0, 0.51, 0.3, 'fabric', CHAR, { r: 0.02 }); vase(-1.08, 0.5, 0.2, 0.3, CLAY, 'matte'); vase(-0.86, 0.5, 0.22, 0.17, '#efe8da', 'matte'); photo(1, 0.13, 0.175, 0.8, 0.5, 0.2, -0.12); at(1.05, 0, 0.2, 0, () => { box(0.2, 0.03, 0.26, 0, 0.5, 0, 'matte', NAVY); box(0.18, 0.03, 0.24, 0.01, 0.53, 0, 'matte', '#e6dcc8'); ball(0.055, 0, 0.615, 0, 'metal', BRASS); }); solid(-1.3, 1.3, 0, 0.4, 0, 0.7); });
    // armchair by the window
    at(1.08, G, 12.62, 2.35, () => { for (const s of [-1, 1]) { rod([s * 0.32, 0, 0.3], [s * 0.32, 0.56, 0.24], 0.017, 'wood', OAK); rod([s * 0.32, 0, -0.36], [s * 0.32, 0.6, -0.2], 0.017, 'wood', OAK); box(0.055, 0.026, 0.66, s * 0.32, 0.55, 0.02, 'wood', OAK, { r: 0.01, grain: 1 }); } cush(0.58, 0.15, 0.6, 0, 0.27, 0.03, 'fabric', '@armchair', { r: 0.05, crown: 0.02 }); at(0, 0.36, -0.28, 0, () => cush(0.58, 0.52, 0.14, 0, 0, 0, 'fabric', '@armchair', { r: 0.05, crown: 0 }), -0.3); at(0, 0.56, -0.08, 0, () => put(K.pillow(0.4, 0.3, 0.12), 'weave', '#efe6d5'), 1.2); solid(-0.33, 0.33, -0.33, 0.33, 0, 0.7); });
    // floor lamp and plants
    plant(0.44, G, 12.98, 1.75, { seed: 5, pr: 0.19, ph: 0.34, n: 44, leaf: 0.32, pot: '#ece4d5', b: [0.09, 9, 9, 13.22] });
    at(3.2, G, 9.42, 0, () => { cyl(0.14, 0.02, 0, 0, 0, 'metal', BLACK); cyl(0.01, 1.42, 0, 0.02, 0, 'metal', BLACK, { lm: 'dot' }); const g = new THREE.CylinderGeometry(0.16, 0.21, 0.26, 32, 1, true); g.translate(0, 1.5, 0); put(g, 'glow', '#fff0d6', { shade: 1, noocc: 1, lm: 'dot', two: 1 }); lamp(0, 1.5, 0, { c: [1, 0.8, 0.58], I: 1.8, r: 0.07, omni: 0.45 }); solid(-0.14, 0.14, -0.14, 0.14, 0, 1.6); });
  });
  set({ layer: 'high', f: 0 }, () => { rail(3.0, 2.2, 2.62, 13.17, 0); });
  set({ layer: 'shell', f: 0 }, () => { curtain(0.55, 2.58, 0.98, 0.02, 13.17, PI, 'drape', '@curtain', 7); curtain(0.55, 2.58, 3.42, 0.02, 13.17, PI, 'drape', '@curtain', 7); });
  aircon(0, XL + 0.045, 2.55, 11, PI / 2); fan(0, 1.95, 10.95, 1.45);
  [[0.9, 9.9], [0.9, 12.2], [3.1, 9.9], [3.1, 12.2], [3.7, 11.1]].forEach(p => downlight(0, ...p));

  // --- Entrance
  set({ layer: 'furn', f: 0 }, () => {
    at(XR, G, 12.42, -PI / 2, () => { box(1.35, 0.86, 0.3, 0, 0.1, 0.15, 'wood', LIGHTOAK, { r: 0.006 }); for (let i = 0; i < 3; i++) { box(0.44, 0.8, 0.014, -0.45 + i * 0.45, 0.13, 0.305, 'lac', '#f1ece1', { r: 0.003 }); for (let j = 0; j < 9; j++) box(0.36, 0.01, 0.006, -0.45 + i * 0.45, 0.22 + j * 0.075, 0.313, 'wood', LIGHTOAK, { lm: 'dot' }); } box(1.38, 0.025, 0.32, 0, 0.96, 0.16, 'wood', LIGHTOAK, { r: 0.004 }); turned([[0.001, 0], [0.1, 0], [0.13, 0.045], [0.12, 0.045], [0.09, 0.012], [0.001, 0.012]], -0.4, 0.985, 0.16, 'ceramic', TERRA); vase(0.42, 0.985, 0.16, 0.26, '#efe8da', 'matte'); stems(0.42, 1.2, 0.16, 6, 0.42, 33, '#9aa07a'); solid(-0.68, 0.68, 0, 0.32, 0, 1); });
    rug('weave', 0.8, 0.5, 4.75, G, 12.85, '#a08c6d');
  });
  set({ layer: 'high', f: 0 }, () => at(XR, 0, 12.42, -PI / 2, () => { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.02, 48); g.rotateX(PI / 2); g.translate(0, 1.62, 0.012); put(g, 'wood', OAK); const m = new THREE.CircleGeometry(0.32, 48); m.translate(0, 1.62, 0.024); put(m, 'mirror', '#ffffff', { lm: 'dot', mir: mirrors.length }); mirrors.push({ p: wpos(0, 1.62, 0.024), n: wdir(0, 0, 1), w: 0.64, h: 0.64, f: 0 }); }));
  downlight(0, 4.9, 12.4, 4.5);
  switchplate(4.16, 1.15, 13.29, PI);

  // --- Dining
  if (SET) SET.dining(); else set({ layer: 'furn', f: 0 }, () => {
    at(1.94, G, 7.91, 0, () => {
      box(2.4, 0.035, 1.0, 0, 0.715, 0, 'wood', OAK, { r: 0.012, s: 2 }); box(1.9, 0.07, 0.06, 0, 0.645, 0, 'wood', OAK); for (const s of [-1, 1]) for (const t of [-1, 1]) rod([s * 1.02, 0, t * 0.4], [s * 0.86, 0.71, t * 0.3], 0.022, 'wood', OAK, { r2: 0.034, n: 14 });
      cush(1.7, 0.006, 0.36, 0, 0.7505, 0, 'weave', '#e9dfcc', { r: 0.002, crown: 0, k: 3 }); vase(-0.12, 0.757, 0, 0.26, '#6f8794'); stems(-0.12, 0.98, 0, 9, 0.4, 44, '#8ba06f', 0.05); turned([[0.001, 0], [0.12, 0], [0.19, 0.07], [0.18, 0.07], [0.11, 0.014], [0.001, 0.014]], 0.42, 0.757, 0, 'wood', WALNUT, { n: 28 }); [[0.38, 0.02, '#c9923f'], [0.47, 0.03, '#b8623f'], [0.42, -0.06, '#c9a23f'], [0.44, 0.0, '#8d9c54']].forEach(([x, z, c], i) => ball(0.042, x, 0.82 + (i === 3 ? 0.045 : 0), z, 'lac', c, { lm: 'dot', n: 14 }));
      [-0.76, 0.0, 0.76].forEach(x => { for (const s of [-1, 1]) { cyl(0.13, 0.012, x, 0.75, s * 0.33, 'ceramic', '#f6f2ea', { n: 28, top: 0.14 }); cyl(0.09, 0.008, x, 0.762, s * 0.33, 'ceramic', DUST, { n: 24, top: 0.1 }); cyl(0.03, 0.09, x + 0.2, 0.75, s * 0.24, 'pane', '#dfeeea', { n: 16, lm: 'dot', open: 1, thin: 1 }); at(x, 0, s * 0.66, s > 0 ? PI : 0, () => chair(WALNUT, '#d9c8a8')); } });
      solid(-1.2, 1.2, -0.92, 0.92, 0, 0.8);
    });
  });
  set({ layer: 'furn', f: 0 }, () => {
    // sideboard under the art
    at(3.75, G, 6.147, 0, () => { box(1.25, 0.6, 0.38, 0, 0.16, 0.19, 'wood', WALNUT, { r: 0.008 }); for (let i = 0; i < 3; i++) box(0.4, 0.55, 0.014, -0.41 + i * 0.41, 0.185, 0.385, 'weave', '#d8bf95', { r: 0.003 }); for (const a of [-0.54, 0.54]) for (const b of [0.07, 0.31]) cyl(0.014, 0.16, a, 0, b, 'metal', BLACK, { lm: 'dot' }); tablelamp(-0.44, 0.76, 0.19, { h: 0.5, tint: '#6f8794', I: 0.9 }); photo(3, 0.17, 0.23, -0.16, 0.76, 0.15, 0.1); photo(0, 0.2, 0.15, 0.07, 0.76, 0.24, -0.08, BLACK, 'matte'); photo(4, 0.1, 0.135, 0.27, 0.76, 0.19, -0.2, BRASS, 'metal'); vase(0.47, 0.76, 0.2, 0.22, '#f1ebdf', 'matte'); solid(-0.63, 0.63, 0, 0.4, 0, 0.8); });
    // storage niche under the upper flight
    plant(5.45, G, 7.55, 1.45, { b: [3, 6.0, 6.2, 11], kind: 'palm', seed: 8, pr: 0.2, ph: 0.32, pot: CLAY });
    at(5.5, G, 8.55, 0, () => { cush(0.5, 0.36, 0.5, 0, 0, 0, 'weave', '#c2a279', { r: 0.12, crown: 0.02 }); solid(-0.25, 0.25, -0.25, 0.25, 0, 0.36); });
  });
  picture(S.id === 'nordic' ? 'art0' : S.art.family, S.id === 'nordic' ? 0.86 : 0.7, S.id === 'nordic' ? 0.64 : 0.7, 3.75, 1.42, 6.147, 0);
  if (!SET) set({ layer: 'ceil', f: 0 }, () => { for (const x of [1.24, 1.94, 2.64]) { cyl(0.05, 0.025, x, CEIL0 - 0.025, 7.91, 'metal', BLACK, { lm: 'dot' }); cyl(0.003, 0.98, x, CEIL0 - 1.0, 7.91, 'metal', BLACK, { lm: 'dot', n: 6 }); turned([[0.02, 0.16], [0.045, 0.15], [0.115, 0.075], [0.145, 0], [0.15, 0], [0.12, 0.08], [0.05, 0.16], [0.02, 0.17]], x, CEIL0 - 1.17, 7.91, 'metal', x === 1.94 ? TERRA : '#d8cdb8', { n: 32 }); ball(0.035, x, CEIL0 - 1.11, 7.91, 'glow', '#ffe2b8', { lm: 'dot', noocc: 1 }); lights.push({ p: [x, CEIL0 - 1.12, 7.91], d: [0, -1, 0], c: [1, 0.84, 0.64], I: 1.5, r: 0.04, k: 1 }); } });
  [[3.7, 7.6], [0.7, 6.7]].forEach(p => downlight(0, ...p)); downlight(0, 3.6, 9.3, 4);

  // --- Kitchen
  set({ layer: 'furn', f: 0 }, () => {
    const z0 = 2.532, z1 = 6.176, d = 0.6, x0 = XL;
    slab(x0, x0 + d - 0.06, 0, 0.1, z0, z1, 'lac', CHAR); slab(x0, x0 + d - 0.02, 0.1, 0.86, z0, z1, 'lac', '@cabinet');
    const cuts = [2.532, 2.98, 3.43, 3.88, 4.09, 4.8, 5.26, 5.72, 6.176]; for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i] + 0.003, b = cuts[i + 1] - 0.003; if (i === 4) { slab(x0 + d - 0.02, x0 + d, 0.24, 0.855, a, b, 'gloss', '#1b1c1d', { r: 0.004 }); slab(x0 + d + 0.02, x0 + d + 0.035, 0.74, 0.755, a + 0.06, b - 0.06, 'metal', STEEL, { lm: 'dot' }); slab(x0 + d - 0.02, x0 + d, 0.105, 0.235, a, b, 'lac', '@cabinet', { r: 0.004 }); } else if (i >= 5) for (const [l, h] of [[0.105, 0.37], [0.376, 0.64], [0.646, 0.855]]) { slab(x0 + d - 0.02, x0 + d, l, h, a, b, 'lac', '@cabinet', { r: 0.004 }); slab(x0 + d, x0 + d + 0.014, h - 0.03, h - 0.02, a + 0.12, b - 0.12, 'metal', BRASS, { lm: 'dot' }); } else { slab(x0 + d - 0.02, x0 + d, 0.105, 0.855, a, b, 'lac', '@cabinet', { r: 0.004 }); slab(x0 + d, x0 + d + 0.014, 0.8, 0.81, a + 0.05, b - 0.05, 'metal', BRASS, { lm: 'dot' }); } }
    // counter with a sink cut-out
    const c = (a, b, e, g) => slab(a, b, 0.86, 0.9, e, g, 'stone', '@counter'); c(x0, x0 + 0.62, 3.6, z1 + 0.02); c(x0, x0 + 0.62, z0 - 0.02, 2.86); c(x0, x0 + 0.13, 2.86, 3.6); c(x0 + 0.53, x0 + 0.62, 2.86, 3.6);
    { const a = x0 + 0.13, b = x0 + 0.53, m = 3.24, t = 0.004; for (const [e, g] of [[2.86, m - 0.01], [m + 0.01, 3.6]]) { slab(a, b, 0.7, 0.704, e, g, 'metal', STEEL); slab(a, a + t, 0.704, 0.9, e, g, 'metal', STEEL); slab(b - t, b, 0.704, 0.9, e, g, 'metal', STEEL); slab(a, b, 0.704, 0.9, e, e + t, 'metal', STEEL); slab(a, b, 0.704, 0.9, g - t, g, 'metal', STEEL); } slab(a, b, 0.8, 0.895, m - 0.01, m + 0.01, 'metal', STEEL); tube([[x0 + 0.08, 0.9, m], [x0 + 0.08, 1.2, m], [x0 + 0.12, 1.28, m], [x0 + 0.24, 1.27, m], [x0 + 0.28, 1.18, m]], 0.012, 'chrome', '#ffffff', { seg: 24 }); }
    at(x0 + 0.31, 0.9, 4.44, 0, () => { box(0.5, 0.008, 0.68, 0, 0, 0, 'gloss', '#17181a', { r: 0.003 }); for (const [a, b, r] of [[-0.1, -0.17, 0.09], [-0.1, 0.17, 0.075], [0.12, -0.17, 0.07], [0.12, 0.17, 0.09]]) { const g = new THREE.RingGeometry(r - 0.004, r, 40); g.rotateX(-PI / 2); g.translate(a, 0.0095, b); put(g, 'matte', '#8c8c8c', { lm: 'dot' }); } cyl(0.11, 0.12, -0.1, 0.01, 0.17, 'lac', TERRA, { n: 28 }); cyl(0.112, 0.012, -0.1, 0.13, 0.17, 'lac', TERRA, { n: 28 }); ball(0.016, -0.1, 0.155, 0.17, 'metal', BRASS, { lm: 'dot', n: 10 }); });
    // worktop things
    at(x0 + 0.24, 0.9, 5.55, PI / 2, () => { box(0.3, 0.02, 0.2, 0.1, 0, 0, 'wood', WALNUT, { r: 0.005 }); at(0.1, 0.02, -0.12, 0, () => box(0.26, 0.36, 0.018, 0, 0, 0, 'wood', LIGHTOAK, { r: 0.008 }), -0.12); for (const [x, t] of [[-0.3, '#efe8da'], [-0.41, '#d9c3a0'], [-0.52, '#efe8da']]) { cyl(0.045, 0.14, x, 0, -0.1, 'ceramic', t, { n: 20 }); cyl(0.046, 0.02, x, 0.14, -0.1, 'wood', OAK, { n: 20 }); } });
    at(x0 + 0.26, 0.9, 3.86, PI / 2, () => { turned([[0.001, 0], [0.08, 0], [0.085, 0.03], [0.065, 0.18], [0.05, 0.2], [0.001, 0.21]], 0, 0, 0, 'metal', '#d9d6cf'); tube([[-0.05, 0.19, 0], [-0.03, 0.27, 0], [0.04, 0.27, 0], [0.06, 0.19, 0]], 0.008, 'matte', BLACK); });
    solid(x0, x0 + 0.62, z0 - 0.02, z1 + 0.02, 0, 0.92);
    // washer by the window
    at(XL + 0.33, G, 2.16, PI / 2, () => { box(0.6, 0.85, 0.6, 0, 0, 0, 'lac', '#f7f6f3', { r: 0.015 }); const g = new THREE.TorusGeometry(0.17, 0.022, 10, 36); g.translate(0, 0.44, 0.305); put(g, 'chrome', '#ffffff'); const q = new THREE.CircleGeometry(0.165, 32); q.translate(0, 0.44, 0.306); put(q, 'gloss', '#2a2f33', { lm: 'dot' }); box(0.56, 0.1, 0.006, 0, 0.72, 0.3, 'lac', '#d9d9d5'); cyl(0.024, 0.02, 0.18, 0.755, 0.3, 'metal', STEEL, { lm: 'dot' }); cush(0.4, 0.22, 0.3, 0, 0.85, 0, 'weave', '#c8ab80', { r: 0.03, crown: 0 }); cush(0.36, 0.08, 0.27, 0, 1.05, 0, 'fabric', '#f4f0e7', { r: 0.03, crown: 0.02, wr: 0.006 }); solid(-0.3, 0.3, -0.3, 0.3, 0, 1); });
    // four-door fridge built into a surround, with the pantry counter beside it
    at(2.974, G, 3.176, -PI / 2, () => set({ layer: 'tall' }, () => {
      const w = 0.908, h = 1.79, d = 0.72, m = S.mat.fridge || 'metal', c = '@fridge', y1 = 0.79, side = m === 'metal' ? 'metal' : 'lac'; tallCap(-w / 2, w / 2, 0.02, d, h, '@fridge');
      box(w, h - 0.05, d - 0.075, 0, 0.04, (d - 0.075) / 2 + 0.005, side, '@fridgeside', { r: 0.006 }); box(w - 0.04, 0.05, d - 0.12, 0, 0, (d - 0.12) / 2, 'matte', BLACK); box(w - 0.02, h - 0.09, 0.02, 0, 0.06, d - 0.07, 'matte', '#17181a');
      for (const s of [-1, 1]) { const x = (s * w) / 4, W2 = w / 2 - 0.006; box(W2, h - y1 - 0.012, 0.058, x, y1 + 0.012, d - 0.029, m, c, { r: 0.007, s: 2 }); box(W2, y1 - 0.075, 0.058, x, 0.055, d - 0.029, m, c, { r: 0.007, s: 2 }); box(0.05, 0.02, 0.1, s * (w / 2 - 0.05), h - 0.012, d - 0.09, 'matte', BLACK, { lm: 'dot' }); }
      box(w - 0.03, 0.005, 0.004, 0, y1 - 0.0085, d - 0.03, 'glow', '#dcebff', { lm: 'dot', noocc: 1 }); // light line between the doors
      { const x = w / 4; box(0.33, 0.56, 0.006, x, 1.0, d + 0.001, 'gloss', '#0c0d0f', { r: 0.002 }); card(0.306, 0.532, x, 1.014, d + 0.0047, 'screen', '#ffffff', { fit: 1 }); }
      { const x = -w / 4; box(0.19, 0.36, 0.005, x, 1.1, d + 0.001, 'gloss', '#0c0d0f', { r: 0.002 }); box(0.15, 0.2, 0.002, x, 1.13, d + 0.004, 'metal', '#5c5f60'); box(0.15, 0.012, 0.03, x, 1.12, d + 0.012, 'metal', '#9a9d9d', { lm: 'dot' }); box(0.13, 0.006, 0.004, x, 1.328, d + 0.006, 'glow', '#dcebff', { lm: 'dot', noocc: 1 }); box(0.03, 0.05, 0.022, x, 1.278, d + 0.012, 'gloss', '#1b1c1d', { lm: 'dot' }); for (let i = -1; i < 2; i++) box(0.018, 0.006, 0.002, x + i * 0.042, 1.39, d + 0.0045, 'glow', '#dcebff', { lm: 'dot', noocc: 1 }); }
      solid(-w / 2, w / 2, 0, d + 0.02, 0, h);
      box(0.018, 2.3, 0.62, w / 2 + 0.012, 0, 0.31, 'lac', '@cabinet'); for (const s of [-1, 1]) box(w / 2 + 0.008, 0.44, 0.02, (s * (w + 0.02)) / 4, 1.86, 0.61, 'lac', '@cabinet', { r: 0.004 }); box(w + 0.018, 0.45, 0.58, 0, 1.855, 0.29, 'lac', '@cabinet'); tallCap(w / 2 + 0.003, w / 2 + 0.021, 0, 0.62, 2.3, '@cabinet');
    }));
    at(2.974, G, 4.254, -PI / 2, () => { const w = 1.19; box(w, 0.76, 0.56, 0, 0.1, 0.28, 'lac', '@cabinet'); box(w, 0.1, 0.5, 0, 0, 0.25, 'lac', CHAR); for (let i = 0; i < 2; i++) { box(w / 2 - 0.008, 0.74, 0.02, (i - 0.5) * (w / 2), 0.11, 0.57, 'lac', '@cabinet', { r: 0.004 }); box(0.34, 0.01, 0.014, (i - 0.5) * (w / 2), 0.8, 0.587, 'metal', BRASS, { lm: 'dot' }); } box(w + 0.01, 0.04, 0.6, 0.004, 0.86, 0.3, 'stone', '@counter', { r: 0.004 });
      box(0.46, 0.27, 0.34, 0.34, 0.9, 0.2, 'metal', '#3a3b3c', { r: 0.012 }); box(0.32, 0.2, 0.006, 0.3, 0.935, 0.373, 'gloss', '#15161a'); box(0.2, 0.3, 0.26, -0.03, 0.9, 0.2, 'gloss', '#2b2b2b', { r: 0.02 }); cyl(0.035, 0.07, -0.03, 0.93, 0.38, 'ceramic', '#f6f2ea', { n: 18 }); for (let i = 0; i < 3; i++) cyl(0.036, 0.08, -0.22 - i * 0.085, 0.9, 0.2, 'ceramic', [TERRA, '#efe8da', DUST][i], { n: 18 }); plant(-0.5, 0.9, 0.34, 0.34, { free: 1, seed: 9, pr: 0.055, ph: 0.09, n: 16, leaf: 0.11, pot: '#f1ebdf' }); solid(-0.6, 0.6, 0, 0.6, 0, 0.95); });
  });
  set({ layer: 'high', f: 0 }, () => {
    slab(XL, XL + 0.008, 0.9, 1.45, 2.51, 6.196, S.mat.splash, '@splash');
    for (const [a, b, n] of [[2.532, 4.06, 3], [4.83, 6.176, 3]]) { slab(XL, XL + 0.33, 1.45, 2.3, a, b, S.mat.cabtop, '@cabtop'); for (let i = 0; i < n; i++) { const w = (b - a) / n; slab(XL + 0.33, XL + 0.35, 1.452, 2.298, a + i * w + 0.002, a + (i + 1) * w - 0.002, S.mat.cabtop, '@cabtop', { r: 0.003 }); } slab(XL, XL + 0.33, 1.44, 1.449, a + 0.1, b - 0.1, 'glow', '#ffe2b8', { lm: 'dot', noocc: 1 }); }
    slab(XL, XL + 0.45, 1.62, 1.68, 4.1, 4.79, 'metal', '#2d2d2d', { r: 0.004 }); slab(XL, XL + 0.26, 1.68, CEIL0, 4.3, 4.59, 'metal', '#2d2d2d');
    for (const z of [3.0, 3.6, 5.2, 5.8]) lights.push({ p: [XL + 0.2, 1.43, z], d: [0, -1, 0], c: [1, 0.86, 0.68], I: 0.7, r: 0.05, k: 1 });
    // open shelves over the pantry counter
    at(2.974, 0, 4.27, -PI / 2, () => { for (const y of [1.5, 1.85]) { box(1.12, 0.03, 0.24, 0, y, 0.12, 'wood', LIGHTOAK, { r: 0.004 }); for (const s of [-0.46, 0.46]) box(0.012, 0.14, 0.012, s, y - 0.14, 0.02, 'metal', BLACK, { lm: 'dot' }); } for (let i = 0; i < 4; i++) cyl(0.05 + (i % 2) * 0.012, 0.09 + (i % 3) * 0.035, -0.46 + i * 0.13, 1.53, 0.12, 'ceramic', ['#efe8da', SAGE, '#f6f2ea', CLAY][i], { n: 18, top: 0.055 }); for (let i = 0; i < 6; i++) cyl(0.1, 0.012, 0.32, 1.53 + i * 0.014, 0.12, 'ceramic', i % 2 ? '#f6f2ea' : DUST, { n: 26, top: 0.11 }); at(0.24, 1.88, 0.12, 0, () => books(0.42, 0, 0, 71, 0.21)); photo(2, 0.17, 0.13, -0.13, 1.88, 0.13, 0.1, BLACK, 'matte'); vase(-0.4, 1.88, 0.12, 0.2, '#6f8794'); });
  });
  if (!SET) picture('art3', 0.8, 1.0, XL, 1.05, 7.91, PI / 2);
  [[1.5, 2.6], [1.5, 4.2], [1.5, 5.7]].forEach(p => downlight(0, ...p, 6));

  // --- Yard and rear
  set({ layer: 'ext', f: 0, d: 0.5 }, () => {
    slab(XL, 2.07, -0.3, -0.08, 0.573, 1.453, 'tileBf', '#b9b2a6'); solids.push({ b: [XL, -0.4, 0.573, 2.07, -0.08, 1.453], f: 0, deck: 1 });
    slab(-0.075, 6.175, -0.4, -0.2, REAR, 2.551, 'imprint', '#c4bfb3', { d: 0.6 }); solids.push({ b: [-3, -0.6, REAR - 3, 9, -0.2, 2.6], f: 0, deck: 1 });
    // boundary walls
    for (const [a, b, c, e] of [[-0.075, XL, REAR, 0.568], [XR, 6.175, REAR, 2.551]]) { slab(a, b, -0.4, 1.7, c, e, 'paint', EXT); solids.push({ b: [a, -0.4, c, b, 2.4, e], f: 0, wall: 1 }); }
    slab(-0.075, 6.175, -0.4, 1.7, REAR - 0.15, REAR, 'paint', EXT); solids.push({ b: [-0.1, -0.4, REAR - 0.15, 6.2, 2.4, REAR], f: 0, wall: 1 });
    // laundry corner
    at(0.5, -0.2, -0.75, 0.25, () => { for (const s of [-1, 1]) { rod([s * 0.4, 0, -0.28], [s * 0.4, 0.95, 0.24], 0.012, 'metal', STEEL); rod([s * 0.4, 0, 0.28], [s * 0.4, 0.95, -0.24], 0.012, 'metal', STEEL); } for (let i = 0; i < 6; i++) rod([-0.4, 0.93, -0.22 + i * 0.088], [0.4, 0.93, -0.22 + i * 0.088], 0.006, 'metal', STEEL, { lm: 'dot' }); [[-0.2, -0.13, '#8aa0ad', 0.3], [0.15, 0.04, '#efe6d5', 0.34], [-0.1, 0.22, '#c98c6b', 0.4]].forEach(([x, z, t, w]) => cush(w, 0.5, 0.022, x, 0.44, z, 'fabric', t, { r: 0.008, crown: 0, k: 5, wr: 0.004 })); solid(-0.42, 0.42, -0.3, 0.3, 0, 0.95); });
    at(3.4, -0.2, -0.62, 0, () => { plant(-1.0, 0, -0.8, 1.2, { seed: 14, n: 26, pot: CLAY, pr: 0.2 }); plant(0.6, 0, -0.85, 0.9, { kind: 'palm', seed: 15, pot: '#8b8a82', pr: 0.18 }); plant(1.9, 0, -0.8, 1.4, { seed: 16, n: 30, pot: '#d9cdbb', pr: 0.2 }); });
    at(5.4, -0.2, 1.7, 0, () => { box(0.8, 0.62, 0.3, 0, 0.12, 0, 'lac', '#e9e8e3', { r: 0.02 }); const g = new THREE.TorusGeometry(0.2, 0.008, 6, 32); g.translate(0.08, 0.44, 0.155); put(g, 'metal', CHAR, { lm: 'dot' }); solid(-0.4, 0.4, -0.15, 0.15, 0, 0.8); });
    tube([[1.99, 0.45, 0.8], [1.93, 0.47, 0.8], [1.9, 0.42, 0.8]], 0.012, 'chrome', '#ffffff'); rod([0.25, -0.05, 0.7], [0.14, 1.25, 0.62], 0.011, 'wood', OAK, { lm: 'dot' }); at(0.26, -0.08, 0.71, 0.3, () => box(0.26, 0.1, 0.05, 0, 0, 0, 'matte', '#c9923f', { r: 0.01 }));
  });
  lights.push({ p: [1.0, 2.95, 1.0], d: [0, -1, 0], c: [1, 0.85, 0.66], I: 3, r: 0.05, k: 1 });

  // --- Bath 4
  tiled(0, 2.216, 4.622, 0.151, 2.551, '@t4', { w: [[1.647, 2.43, 0, 2.1]], s: [[3.5, 4.44, 0, 2.1]], e: [[0.743, 1.358, 1.35, 2.25]] });
  set({ layer: 'shell', f: 0 }, () => { slab(2.226, 3.126, 0, CEIL0, 0.161, 0.454, 'tileB', '@t4x'); slab(3.126, 4.612, 0, 1.12, 0.161, 0.303, 'tileB', '@t4x'); solids.push({ b: [2.2, 0, 0.15, 3.126, 3, 0.454], f: 0, wall: 1 }, { b: [3.126, 0, 0.15, 4.62, 1.1, 0.303], f: 0, wall: 1 }); });
  set({ layer: 'furn', f: 0 }, () => {
    at(2.67, G, 0.454, 0, () => shower({ tint: SAGE })); at(3.53, G, 0.303, 0, wc); at(4.23, G, 0.303, 0, () => vanity(0.62, OAK)); screen(3.13, 0.46, 3.13, 1.25, 0, 0);
    at(2.226, 1.35, 1.25, PI / 2, () => towel('#efe6d5')); at(3.3, 1.12, 0.23, 0, () => { plant(0, 0, 0, 0.3, { free: 1, seed: 19, pr: 0.05, ph: 0.09, n: 14, leaf: 0.1, pot: '#f1ebdf' }); }); rug('weave', 0.5, 0.75, 3.9, G, 1.55, '#d9ccb6');
  });
  bathmirror(0, 0.6, 0.85, 4.23, 1.2, 0.161, 0); downlight(0, 2.7, 0.95, 2.6); downlight(0, 3.9, 1.3, 3.4);

  // --- Bedroom 4 (guest)
  set({ layer: 'furn', f: 0 }, () => {
    slab(XR - 0.02, XR, 0, 1.25, 2.72, 5.35, 'lac', DUST); for (let i = 0; i <= 6; i++) slab(XR - 0.032, XR - 0.02, 0.05, 1.22, 2.76 + i * 0.425, 2.79 + i * 0.425, 'lac', DUST, { d: 0.5 }); slab(XR - 0.04, XR, 1.25, 1.28, 2.72, 5.35, 'lac', DUST);
    at(XR - 0.04 - 0.975, G, 4.15, -PI / 2, () => bed(1.52, 1.95, { head: '#e3d8c5', cover: '#eee7da', slip: DUST, throw: '#7d93a1', cushions: [[0, OCHRE, 0.42]], seed: 3, ...S.beds.bed4 }));
    at(XR - 0.27, G, 3.08, -PI / 2, () => nightstand({ tint: OAK, lampTint: '#efe8da', book: 1 }));
    at(5.12, G, 5.69, PI, () => wardrobe(1.76, 0.58, 2.35, 4, WHITE, { mat: 'wood', door: LIGHTOAK }));
    rug(S.rugs.bed4, 1.3, 2.1, 4.35, G, 4.1);
    at(3.14, G, 3.45, PI / 2, () => { box(0.9, 0.03, 0.36, 0, 0.72, 0.18, 'wood', OAK, { r: 0.006 }); box(0.86, 0.1, 0.33, 0, 0.62, 0.17, 'wood', OAK); for (const s of [-1, 1]) for (const z of [0.05, 0.31]) rod([s * 0.41, 0, z], [s * 0.4, 0.62, z], 0.014, 'wood', OAK, { r2: 0.02 }); vase(-0.3, 0.75, 0.18, 0.2, CLAY, 'matte'); at(0.2, 0.75, 0.18, 0, () => { box(0.2, 0.025, 0.14, 0, 0, 0, 'matte', NAVY, { lm: 'dot' }); box(0.18, 0.02, 0.13, 0, 0.025, 0, 'matte', '#e6dcc8', { lm: 'dot' }); }); solid(-0.45, 0.45, 0, 0.38, 0, 0.75); });
  });
  picture(S.art.bed4, 0.44, 0.6, 3.126, 1.25, 3.45, PI / 2); set({ layer: 'high', f: 0 }, () => rail(1.45, 5.35, 2.4, 2.76, 0));
  set({ layer: 'shell', f: 0 }, () => { curtain(0.32, 2.3, 4.78, 0.06, 2.78, 0, 'drape', '@curtain4', 4, 0.035); curtain(0.28, 2.3, 5.87, 0.06, 2.78, 0, 'drape', '@curtain4', 4, 0.035); });
  aircon(0, 3.126, 2.5, 4.4, PI / 2); fan(0, 4.4, 4.2, 1.2, '#efe8da'); downlight(0, 3.6, 3.2, 3.4); downlight(0, 3.7, 5.3, 3.4);

  // --- Family area
  set({ layer: 'furn', f: 1 }, () => {
    rug(S.rugs.family, 2.75, 1.7, 1.6, U, 7.25);
    at(1.55, U, 8.12, PI, () => sofa(2.3, 0.82, '@sofa2', { n: 2, mat: S.id === 'loft' ? 'velvet' : S.id === 'industrial' ? 'weave' : 'fabric', pillows: [[-0.72, OCHRE, 0.42, 0.1], [-0.42, '#efe6d5', 0.36, -0.1], [0.74, CLAY, 0.42, -0.1]] }));
    at(1.6, U, 7.3, 0, () => { cyl(0.32, 0.03, 0, 0.34, 0, 'wood', OAK, { n: 40 }); cyl(0.07, 0.34, 0, 0, 0, 'wood', OAK, { top: 0.05 }); cyl(0.2, 0.02, 0, 0, 0, 'wood', OAK, { n: 32 }); box(0.2, 0.025, 0.27, 0.08, 0.37, 0.05, 'matte', TERRA); vase(-0.12, 0.37, -0.06, 0.16, '#efe8da', 'matte'); stems(-0.12, 0.51, -0.06, 5, 0.22, 52); solid(-0.3, 0.3, -0.3, 0.3, 0, 0.37); });
    at(1.05, U, 6.148, 0, () => { box(1.75, 0.38, 0.3, 0, 0.14, 0.15, 'wood', OAK, { r: 0.006 }); for (let i = 0; i < 3; i++) box(0.565, 0.33, 0.012, -0.58 + i * 0.58, 0.165, 0.304, 'lac', '#f1ece1', { r: 0.003 }); for (const s of [-0.8, 0.8]) for (const z of [0.05, 0.25]) cyl(0.013, 0.14, s, 0, z, 'metal', BLACK, { lm: 'dot' }); box(1.1, 0.63, 0.03, 0, 0.72, 0.06, 'gloss', '#121314', { r: 0.006 }); box(0.4, 0.012, 0.18, 0, 0.52, 0.14, 'metal', BLACK); box(0.05, 0.22, 0.03, 0, 0.52, 0.09, 'metal', BLACK, { lm: 'dot' }); vase(-0.72, 0.52, 0.15, 0.22, TERRA, 'matte'); photo(2, 0.17, 0.13, 0.72, 0.52, 0.16, -0.15); solid(-0.88, 0.88, 0, 0.32, 0, 0.9); });
    plant(2.98, U, 8.2, 1.35, { b: [0, 9, 6.2, 8.53], seed: 23, n: 32, leaf: 0.27, pot: '#d9cdbb', pr: 0.16 });
  });
  set({ layer: 'high', f: 1 }, () => at(1.5, U, 8.552, PI, () => { box(2.0, 0.03, 0.22, 0, 1.55, 0.11, 'wood', OAK, { r: 0.004 }); at(-0.55, 1.58, 0.11, 0, () => books(0.7, 0, 0, 61, 0.24)); at(0.35, 1.58, 0.11, 0, () => books(0.4, 0, 0, 67, 0.22)); vase(0.72, 1.58, 0.11, 0.2, '#6f8794'); ball(0.07, -0.08, 1.65, 0.11, 'metal', BRASS); }));
  picture(S.id === 'nordic' ? 'art2' : S.art.dining === 'art6' ? 'art2' : S.art.dining, 0.62, 0.62, XL, U + 1.25, 7.25, PI / 2); fan(1, 1.6, 7.35, 1.2); [[0.7, 6.75], [2.7, 6.75], [3.6, 7.5]].forEach(p => downlight(1, ...p, 4.2)); downlight(1, 5.4, 6.8, 4.2); downlight(1, 5.2, 9.0, 4.2);
  picture(S.art.stair1, 0.5, 0.7, XR, 2.6, 9.2, -PI / 2); picture(S.art.stair2, 0.5, 0.7, XR, 3.25, 8.3, -PI / 2);

  // --- Master bedroom
  set({ layer: 'furn', f: 1 }, () => {
    slab(XL, XL + 0.02, U, U + 1.35, 9.5, 12.55, 'wood', WALNUT); for (let i = 0; i < 61; i++) slab(XL + 0.02, XL + 0.036, U, U + 1.35, 9.51 + i * 0.05, 9.54 + i * 0.05, 'wood', WALNUT, { d: 0.45, skip: [1, 3] }); slab(XL, XL + 0.05, U + 1.35, U + 1.38, 9.5, 12.55, 'wood', WALNUT);
    at(XL + 0.045 + 1.05, U, 11.02, PI / 2, () => bed(1.82, 2.1, { head: '#e6dccb', cover: '#f1ebdf', slip: '#cfc3ae', throw: '#a5714e', cushions: [[-0.28, TERRA, 0.42], [0.32, '#d9c3a0', 0.4]], ch: 8, hh: 0.95, seed: 6, ...S.beds.master }));
    at(XL + 0.27, U, 9.82, PI / 2, () => nightstand({ tint: WALNUT, lampTint: '#f1ebdf', book: 1 })); at(XL + 0.27, U, 12.22, PI / 2, () => nightstand({ tint: WALNUT, lampTint: '#f1ebdf' }));
    at(0.97, U, 9.0, 0, () => wardrobe(1.78, 0.59, 2.4, 4, '#efe9dd', { mat: 'lac', door: '#efe9dd', pull: BRASS }));
    rug(S.rugs.master, 2.2, 2.9, 2.15, U, 11.05);
    at(4.078, U, 10.7, -PI / 2, () => { box(1.5, 0.44, 0.4, 0, 0.28, 0.2, 'wood', WALNUT, { r: 0.008 }); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { box(0.73, 0.2, 0.014, -0.37 + i * 0.74, 0.3 + j * 0.21, 0.405, 'wood', WALNUT, { r: 0.003 }); box(0.16, 0.01, 0.014, -0.37 + i * 0.74, 0.4 + j * 0.21, 0.418, 'metal', BRASS, { lm: 'dot' }); } for (const s of [-0.68, 0.68]) for (const z of [0.06, 0.34]) cyl(0.014, 0.28, s, 0, z, 'metal', BRASS, { lm: 'dot' }); vase(0.56, 0.72, 0.2, 0.26, '#efe8da', 'matte'); stems(0.56, 0.94, 0.2, 7, 0.4, 81, '#a59b78'); box(0.22, 0.03, 0.16, -0.5, 0.72, 0.2, 'wood', OAK, { r: 0.006 }); cyl(0.03, 0.08, -0.55, 0.75, 0.2, 'pane', '#e6c98f', { lm: 'dot', thin: 1, n: 14 }); cyl(0.022, 0.06, -0.46, 0.75, 0.2, 'ceramic', DUST, { lm: 'dot', n: 14 }); photo(0, 0.22, 0.165, -0.12, 0.72, 0.17, 0.1, BRASS, 'metal'); photo(1, 0.11, 0.15, 0.13, 0.72, 0.23, -0.12, WALNUT); solid(-0.75, 0.75, 0, 0.42, 0, 0.8); });
    at(0.72, U, 12.88, 2.6, () => { cush(0.62, 0.3, 0.6, 0, 0.12, 0, S.id === 'industrial' ? 'leather' : 'fabric', '@chair2', { r: 0.09, crown: 0.02 }); at(0, 0.3, -0.24, 0, () => cush(0.62, 0.45, 0.18, 0, 0, 0, S.id === 'industrial' ? 'leather' : 'fabric', '@chair2', { r: 0.08, crown: 0 }), -0.15); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.014, 0.13, a * 0.22, 0, b * 0.2, 'wood', WALNUT, { lm: 'dot' }); });
    plant(2.3, U, 9.06, 1.35, { b: [1.9, 9, 8.73, 13], seed: 27, n: 30, leaf: 0.26, pr: 0.17, pot: '#ece4d5' });
  });
  set({ layer: 'high', f: 1 }, () => { rail(2.95, 2.2, U + 2.55, 13.16, 0); });
  set({ layer: 'shell', f: 1 }, () => { curtain(0.5, 2.5, 0.96, U + 0.03, 13.15, PI, 'drape', '@curtainM', 7); curtain(0.5, 2.5, 3.46, U + 0.03, 13.15, PI, 'drape', '@curtainM', 7); curtain(2.0, 2.46, 2.2, U + 0.05, 13.23, 0, 'sheer', '#fbf8f1', 20, 0.028); });
  picture(S.art.master, 0.62, 0.8, 4.078, U + 1.2, 10.7, -PI / 2, WALNUT); aircon(1, 4.078, 2.42, 9.45, -PI / 2); fan(1, 2.2, 11.0, 1.45); [[0.9, 9.8], [3.2, 9.8], [3.2, 12.3], [1.0, 12.6]].forEach(p => downlight(1, ...p, 3.8));

  // --- Master bath
  tiled(1, 4.229, XR, 10.586, 13.29, '@tm', { w: [[12.42, 13.165, 0, 2.1]], s: [[4.987, 5.7, 1.35, 2.25]] });
  set({ layer: 'shell', f: 1 }, () => { slab(5.73, 6.014, U, CEIL1, 10.596, 11.54, 'tileB', '@tmx'); slab(5.73, 6.014, U, U + 1.15, 11.54, 13.28, 'tileB', '@tmx'); solids.push({ b: [5.73, U, 10.5, 6.1, U + 2.9, 11.54], f: 1, wall: 1 }, { b: [5.73, U, 11.54, 6.1, U + 1.1, 13.3], f: 1, wall: 1 }); });
  set({ layer: 'furn', f: 1 }, () => {
    at(5.73, U, 11.05, -PI / 2, () => shower({ heater: 1 })); at(5.73, U, 11.95, -PI / 2, wc); at(5.73, U, 12.8, -PI / 2, () => vanity(0.8, WALNUT, { soap: TERRA })); screen(4.85, 11.49, 5.73, 11.49, U, 1);
    at(4.239, U + 1.35, 11.9, PI / 2, () => towel('#c98c6b')); rug('weave', 0.55, 0.8, 4.95, U, 12.55, '#d9ccb6'); at(5.87, U + 1.15, 11.9, 0, () => { plant(0, 0, 0, 0.32, { free: 1, seed: 29, pr: 0.05, ph: 0.09, n: 14, leaf: 0.1, pot: '#f1ebdf' }); cyl(0.03, 0.1, 0, 0, 0.2, 'glow', '#efe6d5', { lm: 'dot', n: 14, candle: 1 }); });
  });
  bathmirror(1, 0.8, 0.9, 6.014, U + 1.25, 12.75, -PI / 2); downlight(1, 4.95, 11.05, 2.8); downlight(1, 5.0, 12.5, 3.6);

  // --- Bedroom 2 (with study nook)
  set({ layer: 'furn', f: 1 }, () => {
    slab(XL, XL + 0.012, U, U + 1.3, 2.85, 5.39, 'lac', FOREST); slab(XL, XL + 0.03, U + 1.3, U + 1.33, 2.85, 5.39, 'wood', OAK);
    at(XL + 0.03 + 0.97, U, 4.19, PI / 2, () => bed(1.52, 1.94, { wood: OAK, cover: '#6f8576', slip: '#e6dccb', fold: '#efe8da', throw: '#d8c7a3', cushions: [[0.1, OCHRE, 0.42]], seed: 8, ...S.beds.bed2 }));
    at(XL + 0.27, U, 3.14, PI / 2, () => nightstand({ tint: OAK, lampTint: '#b8623f' }));
    at(0.97, U, 5.69, PI, () => wardrobe(1.78, 0.58, 2.35, 4, '#f1ece1', { mat: 'wood', door: OAK }));
    rug(S.rugs.bed2, 1.25, 2.1, 1.75, U, 4.1);
    // desk along the party wall, shelves above
    at(XL, U, 2.2, PI / 2, () => { box(1.16, 0.03, 0.58, 0, 0.72, 0.29, 'wood', OAK, { r: 0.006 }); for (const s of [-1, 1]) { rod([s * 0.54, 0, 0.5], [s * 0.5, 0.72, 0.5], 0.013, 'metal', BLACK, { lm: 'dot' }); rod([s * 0.54, 0, 0.08], [s * 0.5, 0.72, 0.08], 0.013, 'metal', BLACK, { lm: 'dot' }); } box(0.56, 0.33, 0.02, 0.1, 0.89, 0.16, 'gloss', '#16181b', { r: 0.005 }); box(0.05, 0.16, 0.03, 0.1, 0.75, 0.14, 'metal', BLACK, { lm: 'dot' }); box(0.2, 0.01, 0.16, 0.1, 0.75, 0.16, 'metal', BLACK); box(0.4, 0.014, 0.13, 0.1, 0.75, 0.4, 'lac', '#e9e6df', { r: 0.004 }); box(0.06, 0.02, 0.1, 0.4, 0.75, 0.4, 'lac', '#e9e6df', { r: 0.008 }); cyl(0.035, 0.09, -0.4, 0.75, 0.2, 'ceramic', TERRA, { n: 18 }); photo(4, 0.1, 0.135, 0.47, 0.75, 0.18, -0.25, BLACK, 'matte'); at(-0.44, 0.75, 0.42, 0.2, () => { box(0.15, 0.02, 0.21, 0, 0, 0, 'matte', NAVY, { lm: 'dot' }); }); rod([-0.5, 0.75, 0.08], [-0.42, 1.1, 0.08], 0.007, 'metal', BRASS, { lm: 'dot' }); rod([-0.42, 1.1, 0.08], [-0.25, 1.2, 0.2], 0.007, 'metal', BRASS, { lm: 'dot' }); at(-0.24, 1.17, 0.21, 0.7, () => cyl(0.055, 0.07, 0, -0.05, 0, 'metal', BRASS, { top: 0.025 }), 0.4); lamp(-0.23, 1.1, 0.24, { c: [1, 0.84, 0.64], I: 1.0, r: 0.03, k: 1 }); solid(-0.58, 0.58, 0, 0.58, 0, 0.75); });
    at(1.0, U, 2.28, -PI / 2 - 0.35, () => { cyl(0.025, 0.2, 0, 0.2, 0, 'metal', STEEL, { lm: 'dot' }); for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; rod([0, 0.13, 0], [Math.cos(a) * 0.26, 0.06, Math.sin(a) * 0.26], 0.015, 'metal', BLACK, { lm: 'dot' }); ball(0.025, Math.cos(a) * 0.26, 0.027, Math.sin(a) * 0.26, 'matte', BLACK, { lm: 'dot', n: 8 }); } cush(0.46, 0.08, 0.45, 0, 0.42, 0, 'fabric', '#d9ccb6', { r: 0.035, crown: 0.012 }); at(0, 0.56, -0.23, 0, () => cush(0.42, 0.46, 0.06, 0, 0, 0, 'fabric', '#d9ccb6', { r: 0.028, crown: 0 }), -0.12); box(0.04, 0.2, 0.02, 0, 0.42, -0.25, 'metal', BLACK, { lm: 'dot' }); });
  });
  set({ layer: 'high', f: 1 }, () => { at(XL, U, 2.2, PI / 2, () => { for (const y of [1.45, 1.82]) box(1.1, 0.025, 0.22, 0, y, 0.11, 'wood', OAK, { r: 0.004 }); at(-0.12, 1.475, 0.11, 0, () => books(0.78, 0, 0, 91, 0.25)); vase(0.44, 1.475, 0.11, 0.2, CLAY, 'matte'); at(0.25, 1.845, 0.11, 0, () => books(0.5, 0, 0, 97, 0.23)); plant(-0.35, 1.845, 0.12, 0.28, { free: 1, seed: 31, pr: 0.06, ph: 0.09, n: 16, leaf: 0.12, pot: '#f1ebdf' }); }); });
  picture(S.art.bed2, 0.44, 0.6, 2.979, U + 1.2, 4.2, -PI / 2); aircon(1, 2.979, 2.45, 4.75, -PI / 2); fan(1, 1.65, 4.3, 1.2); [[0.8, 3.3], [2.4, 3.4], [2.4, 5.3], [0.75, 2.1]].forEach(p => downlight(1, ...p, 3.4));
  set({ layer: 'shell', f: 1 }, () => { at(0.7, U, 1.66, 0, () => { box(1.16, 0.06, 0.05, 0, 2.22, 0, 'fabric', '#e6dccb'); for (let i = 0; i < 3; i++) cush(1.14, 0.17, 0.035, 0, 2.06 - i * 0.012, i * 0.012, 'fabric', '#e6dccb', { r: 0.015, crown: 0, k: 3 }); }); });

  // --- Bath 2 and Bath 3
  tiled(1, 1.482, 2.979, 0.151, 2.551, '@t2', { n: [[1.79, 2.38, 1.35, 2.25]], s: [[1.6, 2.36, 0, 2.1]] });
  tiled(1, 3.126, 4.627, 0.151, 2.551, '@t3', { n: [[3.737, 4.324, 1.35, 2.25]], s: [[3.746, 4.51, 0, 2.1]] });
  set({ layer: 'shell', f: 1 }, () => { slab(2.676, 2.969, U, CEIL1, 0.161, 1.05, 'tileB', '@t2x'); slab(2.827, 2.969, U, U + 1.12, 1.05, 2.541, 'tileB', '@t2x'); slab(3.136, 3.434, U, CEIL1, 0.161, 1.05, 'tileB', '@t3x'); slab(3.136, 3.282, U, U + 1.12, 1.05, 2.541, 'tileB', '@t3x'); solids.push({ b: [2.676, U, 0.1, 3.434, U + 2.9, 1.05], f: 1, wall: 1 }, { b: [2.827, U, 1.05, 3.282, U + 1.1, 2.6], f: 1, wall: 1 }); });
  set({ layer: 'furn', f: 1 }, () => {
    at(2.676, U, 0.6, -PI / 2, () => shower({ heater: 1, tint: OCHRE })); at(2.827, U, 1.45, -PI / 2, wc); at(2.827, U, 2.15, -PI / 2, () => vanity(0.56, OAK, { d: 0.38, soap: OCHRE })); screen(2.05, 1.05, 2.676, 1.05, U, 1); at(1.492, U + 1.35, 1.45, PI / 2, () => towel('#8d9c84')); rug('weave', 0.48, 0.7, 1.95, U, 1.75, '#cfd3c4');
    at(3.434, U, 0.6, PI / 2, () => shower({ heater: 1, tint: DUST })); at(3.282, U, 1.45, PI / 2, wc); at(3.282, U, 2.15, PI / 2, () => vanity(0.56, LIGHTOAK, { d: 0.38, soap: NAVY })); screen(4.06, 1.05, 3.434, 1.05, U, 1); at(4.617, U + 1.35, 1.45, -PI / 2, () => towel('#8aa0ad')); rug('weave', 0.48, 0.7, 4.15, U, 1.75, '#d3cdbf');
  });
  bathmirror(1, 0.56, 0.85, 2.969, U + 1.22, 2.12, -PI / 2); bathmirror(1, 0.56, 0.85, 3.136, U + 1.22, 2.12, PI / 2); downlight(1, 2.05, 0.6, 2.4); downlight(1, 2.05, 1.8, 3); downlight(1, 4.05, 0.6, 2.4); downlight(1, 4.05, 1.8, 3);

  // --- Bedroom 3
  set({ layer: 'furn', f: 1 }, () => {
    set({ layer: 'shell' }, () => slab(XR - 0.012, XR, U, CEIL1, 2.702, 5.991, 'lac', '@wall3', { d: 0.8 }));
    at(XR - 0.03 - 0.97, U, 4.19, -PI / 2, () => bed(1.52, 1.94, { head: '#c98c6b', cover: '#f3ede2', slip: '#d9b79a', throw: '#8aa0ad', cushions: [[0, NAVY, 0.42]], ch: 1, seed: 11, ...S.beds.bed3 }));
    at(XR - 0.27, U, 3.14, -PI / 2, () => nightstand({ tint: LIGHTOAK, lampTint: '#8aa0ad', book: 1 }));
    at(5.12, U, 5.69, PI, () => wardrobe(1.78, 0.58, 2.35, 4, '#f3efe6', { mat: 'lac', door: '#f3efe6', pull: BLACK }));
    rug(S.rugs.bed3, 1.25, 2.1, 4.3, U, 4.1);
    at(3.126, U, 3.3, PI / 2, () => { for (const y of [0.02, 0.4, 0.78, 1.16]) box(0.84, 0.025, 0.28, 0, y, 0.14, 'wood', LIGHTOAK, { r: 0.004 }); for (const s of [-1, 0, 1]) box(0.022, 1.165, 0.28, s * 0.41, 0.02, 0.14, 'wood', LIGHTOAK); at(-0.2, 0.425, 0.14, 0, () => books(0.34, 0, 0, 101, 0.26)); at(0.22, 0.805, 0.14, 0, () => books(0.32, 0, 0, 103, 0.27)); for (const s of [-0.205, 0.205]) cush(0.34, 0.26, 0.24, s, 0.05, 0.14, 'weave', '#c8ab80', { r: 0.02, crown: 0 }); vase(-0.2, 0.805, 0.14, 0.24, CLAY, 'matte'); ball(0.08, 0.2, 0.505, 0.14, 'lac', OCHRE); plant(-0.22, 1.185, 0.14, 0.42, { free: 1, seed: 37, pr: 0.08, ph: 0.12, n: 20, leaf: 0.15, pot: '#efe8da' }); box(0.18, 0.2, 0.02, 0.2, 1.185, 0.08, 'wood', WALNUT, { r: 0.004 }); solid(-0.42, 0.42, 0, 0.3, 0, 1.2); });
  });
  picture(S.art.bed3, 0.5, 0.38, 3.126, U + 1.62, 3.3, PI / 2, WALNUT); aircon(1, 3.126, 2.45, 4.75, PI / 2); fan(1, 4.4, 4.3, 1.2, '#efe8da'); [[3.6, 3.4], [3.65, 5.3], [5.2, 3.4]].forEach(p => downlight(1, ...p, 3.4));
  set({ layer: 'high', f: 1 }, () => rail(1.45, 5.35, U + 2.4, 2.76, 0)); set({ layer: 'shell', f: 1 }, () => { curtain(0.3, 2.3, 4.77, U + 0.06, 2.78, 0, 'drape', '@curtain3', 4, 0.035); curtain(0.28, 2.3, 5.86, U + 0.06, 2.78, 0, 'drape', '@curtain3', 4, 0.035); });

  // ============================================================ OUTSIDE
  // porch roof belongs to the first floor so the ground-floor cutaway opens it up
  set({ layer: 'floor', f: 1, d: 0.6 }, () => { slab(-0.075, 6.175, CEIL0, H1 - 0.02, 13.44, 16.24, 'paint', EXT); slab(-0.075, 6.175, CEIL0 - 0.12, H1 + 0.22, 16.24, 16.4, 'paint', EXT); slab(1.2, 4.91, CEIL0 - 0.12, CEIL0 + 0.06, 16.4, 16.79, 'metal', BRONZE); slab(XL, XR, CEIL0 - 0.03, CEIL0, 13.6, 16.1, 'clad', '#b98a5c', { grain: 1 }); });
  set({ layer: 'shell', f: 1, d: 0.6 }, () => { // facade: fin, window hood, timber-look screen
    slab(0.93, 1.08, U, CEIL1 + 0.12, 13.44, 14.04, 'paint', EXT); slab(1.08, 3.5, U + 2.45, U + 2.55, 13.44, 14.0, 'paint', EXT); slab(4.36, 5.8, U + 2.4, U + 2.5, 13.44, 14.04, 'metal', BRONZE); for (let i = 0; i < 13; i++) slab(3.55 + i * 0.075, 3.59 + i * 0.075, U, CEIL1 + 0.05, 13.44, 13.52, 'clad', '#a8764a', { d: 0.6 }); slab(XL, 0.93, U, U + 2.9, 13.44, 13.455, 'tileB', '#d9cdb8');
  });
  set({ layer: 'ext', f: 0, d: 0.45 }, () => {
    slab(-0.075, 6.175, -0.3, -0.02, 13.44, 14.05, 'tileF', '#d8cfbf'); slab(-0.075, 6.175, -0.35, -0.15, 14.05, FRONT, 'imprint', '#cfc8ba'); solids.push({ b: [-0.1, -0.5, 13.44, 6.2, -0.02, 14.05], f: 0, deck: 1 }, { b: [-4, -0.5, 14.05, 10, -0.15, 24], f: 0, deck: 1 });
    slab(5.77, XR, -0.02, 1.5, 13.44, 14.33, 'paint', EXT); slab(5.755, 5.77, 0.35, 1.3, 13.55, 14.2, 'metal', '#8a8d8b', { r: 0.004 }); solids.push({ b: [5.75, -0.3, 13.44, 6.1, 1.5, 14.33], f: 0, wall: 1 });
    slab(4.267, 5.26, -0.02, -0.005, 13.6, 14.0, 'weave', '#8d7a5d');
    // side fences, gate posts, gate
    for (const [a, b] of [[-0.075, XL], [XR, 6.175]]) { slab(a, b, -0.35, 1.05, 13.44, FRONT, 'paint', EXT); slab(a - 0.01, b + 0.01, 1.05, 1.09, 13.44, FRONT, 'stone', '#cfc8ba'); solids.push({ b: [a, -0.4, 13.44, b, 2.2, FRONT], f: 0, wall: 1 }); }
    slab(XL, 0.62, -0.15, 1.55, FRONT - 0.2, FRONT, 'paint', EXT); slab(5.5, XR, -0.15, 1.55, FRONT - 0.2, FRONT, 'paint', EXT); slab(5.55, 5.95, 0.85, 1.1, FRONT, FRONT + 0.015, 'metal', '#3f5748'); slab(0.12, 0.56, 0.1, 0.8, FRONT, FRONT + 0.015, 'metal', '#8a8d8b');
    for (const [a, b] of [[0.64, 3.04], [3.08, 5.48]]) { slab(a, b, -0.05, 0.0, FRONT - 0.14, FRONT - 0.09, 'metal', BRONZE); slab(a, b, 1.35, 1.4, FRONT - 0.14, FRONT - 0.09, 'metal', BRONZE); for (let i = 0; i < 24; i++) slab(a + 0.02 + i * 0.1, a + 0.06 + i * 0.1, 0, 1.35, FRONT - 0.13, FRONT - 0.1, i % 2 ? 'metal' : 'clad', i % 2 ? BRONZE : '#a8764a', { lm: 'dot' }); }
    solids.push({ b: [-0.2, -0.4, FRONT - 0.2, 6.3, 2.4, FRONT], f: 0, wall: 1 });
    // planter
    slab(XL + 0.02, 0.5, -0.15, 0.3, 13.5, 14.35, 'paint', '#d9d2c4'); solids.push({ b: [XL, -0.2, 13.44, 0.5, 1, 14.35], f: 0 }); { const q = rng(55); for (let i = 0; i < 70; i++) at(0.12 + q() * 0.36, 0.28, 13.55 + q() * 0.75, q() * 6.28, () => put(K.leaf(0.35 + q() * 0.3, 0.05, 0.9, 4), 'leaf', q() < 0.5 ? '#6d8a4c' : '#87a05c', { lm: 'dot', noocc: 1 }), -1.0 + q() * 0.4); }
    plant(3.75, -0.02, 13.72, 1.15, { seed: 41, n: 26, leaf: 0.24, pot: CLAY, pr: 0.17 }); at(5.55, -0.15, 15.3, 0.12, () => bicycle());
    at(1.75, -0.15, 16.55, 0, car);
  });
  lights.push({ p: [4.75, 3.0, 14.6], d: [0, -1, 0], c: [1, 0.86, 0.68], I: 5, r: 0.05, k: 1.6 }, { p: [1.6, 3.0, 14.8], d: [0, -1, 0], c: [1, 0.86, 0.68], I: 5, r: 0.05, k: 1.6 });
  set({ layer: 'floor', f: 1 }, () => { for (const x of [4.75, 1.6]) cyl(0.05, 0.006, x, CEIL0 - 0.036, x > 3 ? 14.6 : 14.8, 'glow', '#ffe2b8', { lm: 'dot', noocc: 1 }); });

  function bicycle() { // leaning along z
    const T = (a, b) => rod(a, b, 0.015, 'lac', FOREST, { lm: 'dot' }); for (const z of [-0.5, 0.52]) { const g = new THREE.TorusGeometry(0.32, 0.017, 8, 40); g.rotateY(PI / 2); g.translate(0, 0.34, z); put(g, 'matte', '#2a2a2a', { lm: 'dot' }); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; rod([0, 0.34, z], [0, 0.34 + Math.sin(a) * 0.31, z + Math.cos(a) * 0.31], 0.0015, 'chrome', '#ffffff', { lm: 'dot', n: 4 }); } }
    T([0, 0.34, 0.52], [0, 0.32, 0.1]); T([0, 0.32, 0.1], [0, 0.78, 0.24]); T([0, 0.34, 0.52], [0, 0.7, 0.22]); T([0, 0.32, 0.1], [0, 0.74, -0.32]); T([0, 0.7, 0.22], [0, 0.82, -0.29]); T([0, 0.34, -0.5], [0, 0.95, -0.27]); box(0.12, 0.05, 0.24, 0, 0.78, 0.27, 'matte', WALNUT, { r: 0.02 }); rod([-0.26, 0.98, -0.2], [0.26, 0.98, -0.2], 0.012, 'chrome', '#ffffff', { lm: 'dot' }); solid(-0.12, 0.12, -0.8, 0.85, 0, 1);
  }
  function car() { // compact hatchback, nose towards the street (+z)
    const paint = '#5f7a78', ring = (z, w, lo, belt, top, tw) => { const h = [[-w * 0.86, lo], [-w, lo + 0.12], [-w * 1.0, belt - 0.12], [-w * 0.965, belt], [-tw * 1.02, belt + (top - belt) * 0.6], [-tw * 0.9, top - 0.012], [-tw * 0.45, top + 0.006]]; return [...h, ...h.map(p => [-p[0], p[1]]).reverse()].map(p => [p[0], p[1], z]); };
    const B = [[-2.02, 0.7, 0.42, 0.74, 0.8, 0.62], [-1.98, 0.8, 0.28, 0.84, 0.92, 0.7], [-1.8, 0.86, 0.22, 0.92, 0.98, 0.76], [-1.0, 0.88, 0.2, 0.93, 0.97, 0.8], [0, 0.885, 0.2, 0.91, 0.95, 0.82], [0.75, 0.88, 0.2, 0.89, 0.95, 0.8], [1.35, 0.87, 0.2, 0.83, 0.9, 0.74], [1.78, 0.83, 0.22, 0.74, 0.8, 0.68], [1.98, 0.74, 0.3, 0.64, 0.7, 0.58], [2.04, 0.62, 0.4, 0.56, 0.6, 0.48]];
    put(K.loft(B.map(b => ring(...b))), 'carpaint', paint, { d: 1.4 });
    const cab = (z, w, tw, y1) => [[-w, 0.86], [-w * 0.985, 0.97], [-tw, y1 - 0.05], [-tw * 0.86, y1], [tw * 0.86, y1], [tw, y1 - 0.05], [w * 0.985, 0.97], [w, 0.86]].map(p => [p[0], p[1], z]);
    put(K.loft([cab(-1.86, 0.74, 0.68, 0.99), cab(-1.55, 0.78, 0.62, 1.38), cab(-1.2, 0.8, 0.62, 1.47), cab(-0.3, 0.81, 0.63, 1.5), cab(0.15, 0.81, 0.62, 1.44), cab(0.62, 0.8, 0.64, 1.18), cab(1.0, 0.76, 0.7, 0.96)]), 'gloss', '#1a2023', { d: 1.4 });
    const roof = (z, w, y) => [[-w, y - 0.03], [-w * 0.94, y + 0.012], [0, y + 0.028], [w * 0.94, y + 0.012], [w, y - 0.03], [0, y - 0.02]].map(p => [p[0], p[1], z]); put(K.loft([roof(-1.62, 0.6, 1.36), roof(-1.2, 0.615, 1.475), roof(-0.3, 0.62, 1.505), roof(0.12, 0.605, 1.455)]), 'carpaint', paint, { d: 1.2 });
    for (const s of [-1, 1]) { for (const [a, b] of [[[0.6, 0.12, 1.455], [0.72, 0.98, 0.965]], [[0.61, -1.6, 1.37], [0.74, -1.84, 0.97]], [[0.635, -0.42, 1.47], [0.8, -0.4, 0.93]]]) rod([s * a[0], a[2], a[1]], [s * b[0], b[2], b[1]], 0.026, 'carpaint', paint, { lm: 'dot' });
      for (const z of [-1.27, 1.27]) { const w = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 32); w.rotateZ(PI / 2); w.translate(s * 0.848, 0.34, z); put(w, 'matte', '#161616'); const t = new THREE.TorusGeometry(0.255, 0.062, 12, 36); t.rotateY(PI / 2); t.translate(s * 0.86, 0.315, z); put(t, 'matte', '#242424'); const r = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 32); r.rotateZ(PI / 2); r.translate(s * 0.885, 0.315, z); put(r, 'metal', '#8f9293'); for (let i = 0; i < 5; i++) at(s * 0.902, 0.315, z, 0, () => box(0.012, 0.18, 0.045, 0, 0.02, 0, 'metal', '#d4d6d6', { lm: 'dot' }), (i * 2 * PI) / 5); }
      box(0.16, 0.09, 0.07, s * 0.92, 0.95, 0.62, 'carpaint', paint, { r: 0.03, s: 2 }); at(s * 0.56, 0.62, 1.93, s * 0.32, () => box(0.32, 0.09, 0.05, 0, 0, 0, 'gloss', '#f2f4f2', { r: 0.02, s: 2 })); at(s * 0.62, 0.72, -1.985, s * -0.2, () => box(0.24, 0.12, 0.05, 0, 0, 0, 'gloss', '#8f1f1a', { r: 0.02, s: 2 })); for (const z of [-0.62, 0.28]) box(0.02, 0.022, 0.16, s * 0.885, 0.8, z, 'carpaint', paint, { lm: 'dot', r: 0.006 }); for (const z of [-0.42, 0.62]) box(0.004, 0.6, 0.006, s * 0.886, 0.28, z, 'matte', '#2c3a39', { lm: 'dot' }); }
    box(1.0, 0.13, 0.03, 0, 0.36, 2.01, 'gloss', '#1b1c1d', { r: 0.02 }); box(0.42, 0.1, 0.012, 0, 0.5, -2.03, 'matte', '#161616'); solid(-0.95, 0.95, -2.08, 2.1, 0, 1.4);
  }

  // street, neighbours, trees
  set({ layer: 'street', f: 0, d: 0.12 }, () => {
    slab(-40, 46, -0.6, -0.25, FRONT + 1.6, FRONT + 8.4, 'asphalt', '#6f6f6c', { d: 0.08 }); slab(-40, 46, -0.6, -0.17, FRONT + 1.35, FRONT + 1.6, 'imprint', '#cfcac0', { d: 0.1 }); slab(-40, 46, -0.6, -0.17, FRONT + 8.4, FRONT + 8.65, 'imprint', '#cfcac0', { d: 0.1 });
    slab(0.62, 5.5, -0.6, -0.16, FRONT, FRONT + 1.35, 'imprint', '#cfc8ba', { d: 0.3 }); slab(-40, 0.62, -0.6, -0.18, FRONT, FRONT + 1.35, 'grass', '#7d9b55', { d: 0.1 }); slab(5.5, 46, -0.6, -0.18, FRONT, FRONT + 1.35, 'grass', '#7d9b55', { d: 0.1 });
    slab(-40, 46, -0.6, -0.18, FRONT + 8.65, FRONT + 40, 'grass', '#7d9b55', { d: 0.05 }); slab(-40, 46, -0.6, -0.42, -30, REAR - 0.15, 'grass', '#7d9b55', { d: 0.06 });
    for (let i = 0; i < 9; i++) flat(1.6, 0.12, -14 + i * 4, -0.245, FRONT + 5, 'matte', '#dcd8cc', { lm: 'dot' });
    // the terrace row carries on both sides
    for (const [n, dir] of [[-1, -1], [1, 1], [-2, -1], [2, 1]]) { const o = n * 6.25, a = o - 0.075 + (dir > 0 ? 0 : 0), b = a + 6.24; const X = (p0, p1, y0, y1, z0, z1, m, t) => { const l = dir > 0 === (Math.abs(n) % 2 === 1) ? b - (p1 - 0) : a + p0, h = dir > 0 === (Math.abs(n) % 2 === 1) ? b - p0 : a + p1; slab(l, h, y0, y1, z0, z1, m, t, { noocc: 1 }); };
      const e = 0.005; X(e, 6.24 - e, -0.3, 7.1, 2.56, 13.43, 'paint', EXT); X(1.4, 4.85, -0.3, 7.1, 0, 2.56, 'paint', EXT); X(e, 6.24 - e, 2.93, 3.5, 13.43, 16.4, 'paint', EXT); X(1.0, 1.15, 3.5, 6.4, 13.43, 14.0, 'paint', EXT); X(1.15, 3.4, 3.85, 5.65, 13.43, 13.45, 'gloss', '#39474a'); X(1.1, 3.4, 0, 2.4, 13.43, 13.45, 'gloss', '#39474a'); X(4.3, 5.3, 0, 2.3, 13.43, 13.45, 'wood', WALNUT); X(3.6, 4.6, 3.5, 6.3, 13.43, 13.5, 'clad', '#a8764a'); X(e, 6.24 - e, -0.35, -0.15, 13.43, FRONT, 'imprint', '#cfc8ba'); X(e, 6.24 - e, -0.42, -0.2, REAR, 2.55, 'imprint', '#c4bfb3'); X(0.7, 5.5, 0, 1.35, FRONT - 0.13, FRONT - 0.1, 'metal', BRONZE); X(e, 0.7, -0.2, 1.55, FRONT - 0.2, FRONT, 'paint', EXT); X(5.5, 6.24 - e, -0.2, 1.55, FRONT - 0.2, FRONT, 'paint', EXT); slab(dir > 0 ? b : a, (dir > 0 ? b : a) + 0.01, -0.3, 1.05, 13.43, FRONT, 'paint', EXT); X(e, 6.24 - e, -0.4, 1.7, REAR - 0.15, REAR, 'paint', EXT); }
  });
  const tree = (x, z, h, seed, lay = 'street') => set({ layer: lay, f: 0 }, () => at(x, -0.2, z, 0, () => { const q = rng(seed); tube([[0, 0, 0], [0.06, h * 0.25, 0.03], [-0.04, h * 0.5, 0], [0.02, h * 0.8, 0.02]], 0.075, 'wood', '#9a8671', { lm: 'uv', seg: 10, n: 9 }); for (let k = 0; k < 9; k++) { const a = q() * 6.28, r = h * (0.08 + 0.17 * q()), cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = h * (0.55 + 0.4 * q()), R0 = h * (0.13 + 0.07 * q()); rod([0, h * 0.42, 0], [cx, cy, cz], 0.03, 'wood', '#9a8671', { r2: 0.01, lm: 'dot', n: 6 }); for (let c = 0; c < 6; c++) { const pos = [], idx = []; for (let i = 0; i < 42; i++) { const u = q() * 2 - 1, t = q() * 6.28, s = Math.sqrt(1 - u * u), rr = R0 * (0.55 + 0.5 * q()), px = cx + s * Math.cos(t) * rr * 1.25, py = cy + u * rr * 0.85, pz = cz + s * Math.sin(t) * rr * 1.25, g = K.leaf(0.17 + q() * 0.12, 0.1, 0.5, 2); g.rotateX(-0.6 + q() * 1.4); g.rotateY(q() * 6.28); const A = g.attributes.position, o = pos.length / 3; for (let j = 0; j < A.count; j++) pos.push(A.getX(j) + px, A.getY(j) + py, A.getZ(j) + pz); idx.push(...Array.from(g.index.array, j => j + o)); } const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G2.setIndex(idx); G2.computeVertexNormals(); const nn = G2.attributes.normal; for (let j = 0; j < nn.count; j++) { const v = new THREE.Vector3(pos[j * 3] - cx, (pos[j * 3 + 1] - cy) * 1.2 + 0.1, pos[j * 3 + 2] - cz).normalize(); nn.setXYZ(j, nn.getX(j) * 0.4 + v.x * 0.6, nn.getY(j) * 0.4 + v.y * 0.6, nn.getZ(j) * 0.4 + v.z * 0.6); } put(G2, 'leaf', ['#6f8f4a', '#7f9d55', '#5f8142', '#88a55e'][(q() * 4) | 0], { lm: 'dot', noocc: 1 }); } } }));
  [[-2.2, FRONT + 0.7, 5.2, 201], [8.6, FRONT + 0.7, 5.6, 202], [-9, FRONT + 11, 6.5, 203], [1.5, FRONT + 11.5, 6.8, 204], [7.2, FRONT + 11, 6.2, 205], [15, FRONT + 12, 6.6, 206], [-1.5, -5, 5.5, 207], [4.2, -6, 6, 208], [9.5, -5.2, 5.6, 209]].forEach(t => tree(...t));

  return { prims, caps, solids, lights, doors, fans, mirrors, walls };
}
