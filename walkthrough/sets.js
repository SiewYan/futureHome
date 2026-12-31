// sets.js: the furniture that changes with the style: living room, dining table, chairs and lamps, kitchen lamps.
// Each set stays inside the same footprints, so the walking routes and doors stay clear in every style.
import { XL, CEIL0 } from './plan.js';

export function makeSets(T, S) {
  const { THREE, K, PI, set, at, box, slab, cyl, ball, tube, rod, turned, cush, card, put, solid, lamp, lights, rug, plant, vase, stems, books, picture, photo, chair, BLACK, STEEL } = T;
  const each = (a, b, fn) => { for (const x of a) for (const z of b) fn(x, z); };
  const globe = (x, y, z, r, tint, I, c = [1, 0.66, 0.4]) => { ball(r, x, y, z, 'glow', tint, { noocc: 1, lm: 'dot', n: 30 }); lamp(x, y, z, { c, I, r: 0.05, omni: 0.45 }); };
  const cord = (x, y, z) => { cyl(0.05, 0.025, x, CEIL0 - 0.025, z, 'metal', BLACK, { lm: 'dot' }); cyl(0.003, CEIL0 - y, x, y, z, 'metal', BLACK, { lm: 'dot', n: 6 }); };
  const beam = (z, x0 = XL, x1 = 4.4, h = 0.13) => slab(x0, x1, CEIL0 - h, CEIL0 - 0.002, z - 0.06, z + 0.06, 'wood', '@wooddark', { d: 0.6 });
  const oval = (a, b, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * a, Math.sin((i / n) * 2 * PI) * b]);
  const disc = (a, b, h, y, mat, tint, o = {}) => { const g = new THREE.CylinderGeometry(1, 1, h, o.n || 48); g.scale(a, 1, b); g.translate(0, y + h / 2, 0); put(g, mat, tint, o); };
  // seat or back made of small pads, so it reads as buttoned leather
  const tufted = (w, d, h, nx, nz, mat, tint) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) cush(w / nx + 0.006, h, d / nz + 0.006, -w / 2 + (w / nx) * (i + 0.5), 0, -d / 2 + (d / nz) * (j + 0.5), mat, tint, { r: 0.034, crown: 0.012, k: 2, d: 0.8 }); };
  const media = (y, w = 1.24) => { const h = w * 0.573; box(w, h, 0.03, 0, y, 0.05, 'gloss', '#121314', { r: 0.006 }); };
  const console_ = (w, h, d, y, tint, doors, front, frontTint, o = {}) => { box(w, h, d, 0, y, d / 2, 'wood', tint, { r: 0.008 }); const pw = w / doors; for (let i = 0; i < doors; i++) box(pw - 0.03, h - 0.05, 0.014, -w / 2 + pw * (i + 0.5), y + 0.025, d + 0.004, front, frontTint, { r: 0.003 }); if (!o.float) each([-w / 2 + 0.12, w / 2 - 0.12], [0.07, d - 0.07], (x, z) => rod([x * 1.03, 0, z], [x, y, z], 0.012, o.leg || 'wood', o.legTint || tint, { r2: 0.02, lm: 'dot' })); solid(-w / 2, w / 2, 0, d + 0.02, 0, y + h); };

  // ---------------------------------------------------------------- seats
  function sectional(w, d, L, mat, tint) { // chaise on the +x side, front +z
    const cw = 1.0, arm = 0.2, zc = d / 2 + (L - d) / 2;
    cush(w - 0.05, 0.22, d - 0.05, 0, 0.07, 0, mat, tint, { r: 0.05, crown: 0, k: 3 }); cush(cw - 0.03, 0.22, L - d + 0.05, w / 2 - cw / 2 - 0.01, 0.07, zc - 0.03, mat, tint, { r: 0.05, crown: 0, k: 3 });
    for (const s of [-1, 1]) cush(arm, 0.52, d, s * (w / 2 - arm / 2), 0.07, 0, mat, tint, { r: 0.08, crown: 0.015, k: 3 });
    cush(w - 0.04, 0.6, 0.2, 0, 0.09, -d / 2 + 0.1, mat, tint, { r: 0.075, crown: 0.01, k: 4 });
    const iw = w - 2 * arm - (cw - arm), n = 2; for (let i = 0; i < n; i++) cush(iw / n - 0.006, 0.2, d - 0.22, -w / 2 + arm + (iw / n) * (i + 0.5), 0.265, 0.1, mat, tint, { r: 0.065, crown: 0.03, k: 6, wr: 0.003, seed: i + 2 });
    cush(cw - arm - 0.004, 0.2, L - 0.22, w / 2 - arm - (cw - arm) / 2, 0.265, 0.1 + (L - d) / 2, mat, tint, { r: 0.065, crown: 0.03, k: 7, wr: 0.003, seed: 5 });
    for (let i = 0; i < 3; i++) { const bw = (w - 2 * arm) / 3; at(-w / 2 + arm + bw * (i + 0.5), 0.45, -d / 2 + 0.29, 0, () => cush(bw - 0.01, 0.42, 0.21, 0, 0, 0, mat, tint, { r: 0.085, crown: 0.01, k: 6, wr: 0.006, seed: i + 8 }), -0.2); }
    solid(-w / 2, w / 2, -d / 2, d / 2, 0, 0.8); solid(w / 2 - cw, w / 2, d / 2 - 0.1, d / 2 + L - d, 0, 0.45);
  }
  const pillow = (x, y, z, s, ry, mat, tint, lean = 0.32) => at(x, y, z, ry, () => put(K.pillow(s, s, 0.16), mat, tint), PI / 2 - lean);

  function lounge(mat, tint, frame, frameTint) { // buttoned easy chair on two flat runners, faces +z
    for (const s of [-1, 1]) { const x = s * 0.33; tube([[x, 0.3, -0.36], [x, 0.03, -0.3], [x, 0.014, 0.1], [x, 0.03, 0.38], [x, 0.33, 0.34]], 0.013, frame, frameTint, { seg: 22 }); rod([x, 0.33, 0.34], [x, 0.27, -0.27], 0.012, frame, frameTint, { lm: 'dot' }); rod([x, 0.27, -0.27], [x, 0.84, -0.47], 0.012, frame, frameTint, { lm: 'dot' }); }
    rod([-0.33, 0.27, -0.26], [0.33, 0.27, -0.26], 0.01, frame, frameTint, { lm: 'dot' }); rod([-0.33, 0.33, 0.33], [0.33, 0.33, 0.33], 0.01, frame, frameTint, { lm: 'dot' });
    at(0, 0.315, 0.03, 0, () => tufted(0.7, 0.66, 0.11, 4, 4, mat, tint), -0.09); at(0, 0.62, -0.385, 0, () => tufted(0.7, 0.62, 0.1, 4, 4, mat, tint), PI / 2 - 0.34);
    solid(-0.36, 0.36, -0.42, 0.38, 0, 0.8);
  }
  function slingChair(mat, tint) { // timber easy chair with a woven seat, faces +z
    for (const s of [-1, 1]) { rod([s * 0.31, 0, 0.33], [s * 0.31, 0.6, 0.27], 0.018, 'wood', '@wood'); rod([s * 0.31, 0, -0.4], [s * 0.31, 0.63, -0.25], 0.018, 'wood', '@wood'); box(0.06, 0.026, 0.74, s * 0.31, 0.6, 0.0, 'wood', '@wood', { r: 0.01, grain: 1 }); rod([s * 0.27, 0.36, 0.3], [s * 0.27, 0.25, -0.3], 0.017, 'wood', '@wood', { lm: 'dot' }); rod([s * 0.27, 0.25, -0.3], [s * 0.27, 0.92, -0.52], 0.017, 'wood', '@wood'); }
    for (const [y, z] of [[0.36, 0.29], [0.25, -0.29], [0.92, -0.52]]) rod([-0.31, y, z], [0.31, y, z], 0.015, 'wood', '@wood', { lm: 'dot' });
    at(0, 0.3, 0.0, 0, () => box(0.52, 0.016, 0.6, 0, 0, 0, mat, tint), -0.185); at(0, 0.27, -0.31, 0, () => box(0.52, 0.66, 0.014, 0, 0, 0, mat, tint), -0.317);
    solid(-0.34, 0.34, -0.45, 0.35, 0, 0.8);
  }

  // ---------------------------------------------------------------- dining
  function caneChair(tint, seatMat, seatTint, backMat = 'cane', backTint = '#d9bf95') { // faces +z
    for (const s of [-1, 1]) { rod([s * 0.2, 0, 0.2], [s * 0.19, 0.45, 0.19], 0.014, 'wood', tint, { r2: 0.018 }); rod([s * 0.2, 0, -0.23], [s * 0.195, 0.45, -0.2], 0.014, 'wood', tint, { r2: 0.018 }); rod([s * 0.195, 0.45, -0.2], [s * 0.2, 0.84, -0.27], 0.017, 'wood', tint, { r2: 0.015 }); }
    box(0.44, 0.045, 0.43, 0, 0.41, 0, 'wood', tint, { r: 0.012 }); cush(0.4, 0.035, 0.39, 0, 0.45, 0, seatMat, seatTint, { r: 0.016, crown: 0.012, k: 4 });
    at(0, 0.53, -0.213, 0, () => { box(0.39, 0.28, 0.012, 0, 0.025, 0, backMat, backTint); box(0.42, 0.032, 0.024, 0, 0, 0, 'wood', tint, { r: 0.006 }); box(0.42, 0.036, 0.026, 0, 0.29, 0, 'wood', tint, { r: 0.008 }); }, -0.177);
  }
  function metalChair(tint) { // steel frame, timber seat, faces +z
    for (const s of [-1, 1]) { rod([s * 0.22, 0, 0.21], [s * 0.17, 0.44, 0.17], 0.013, 'metal', tint, { lm: 'dot' }); rod([s * 0.22, 0, -0.24], [s * 0.17, 0.44, -0.17], 0.013, 'metal', tint, { lm: 'dot' }); tube([[s * 0.17, 0.44, -0.17], [s * 0.185, 0.66, -0.23], [s * 0.16, 0.84, -0.27], [0, 0.875, -0.285]], 0.012, 'metal', tint, { seg: 14 }); rod([s * 0.2, 0.17, 0.195], [s * 0.2, 0.17, -0.215], 0.008, 'metal', tint, { lm: 'dot' }); }
    cyl(0.215, 0.035, 0, 0.44, 0, 'wood', '@wood', { n: 32 }); box(0.09, 0.42, 0.006, 0, 0.46, -0.215, 'metal', tint, { lm: 'dot' }); at(0, 0.7, -0.262, 0, () => box(0.3, 0.1, 0.008, 0, 0, 0, 'metal', tint, { r: 0.003 }), -0.16);
  }
  const laid = (cloth, plate, bowl, deco) => { // table setting on a top at 0.75
    if (cloth) cush(1.7, 0.006, 0.36, 0, 0.7505, 0, 'weave', cloth, { r: 0.002, crown: 0, k: 3 }); deco?.();
    for (const x of [-0.76, 0, 0.76]) for (const s of [-1, 1]) { cyl(0.13, 0.012, x, 0.75, s * 0.33, 'ceramic', plate, { n: 28, top: 0.14 }); cyl(0.09, 0.008, x, 0.762, s * 0.33, 'ceramic', bowl, { n: 24, top: 0.1 }); cyl(0.03, 0.09, x + 0.2, 0.75, s * 0.24, 'pane', '#dfeeea', { n: 16, lm: 'dot', open: 1, thin: 1 }); }
  };
  const seats = fn => { for (const x of [-0.76, 0, 0.76]) for (const s of [-1, 1]) at(x, 0, s * 0.66, s > 0 ? PI : 0, fn); solid(-1.2, 1.2, -0.92, 0.92, 0, 0.8); };
  const longTop = (tint, mat = 'wood') => { box(1.6, 0.035, 1.0, 0, 0.715, 0, mat, tint, { r: 0.01 }); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.035, 32, 1, false, s > 0 ? 0 : PI, PI); g.scale(0.8, 1, 1); g.translate(s * 0.79, 0.7325, 0); put(g, mat, tint); } };
  const fruit = () => { turned([[0.001, 0], [0.12, 0], [0.19, 0.07], [0.18, 0.07], [0.11, 0.014], [0.001, 0.014]], 0.42, 0.757, 0, 'wood', '@wooddark', { n: 28 }); [[0.38, 0.02, '#d59d38'], [0.47, 0.03, '#db5a2e'], [0.42, -0.06, '#d9a23f'], [0.44, 0, '#8d9c54']].forEach(([x, z, c], i) => ball(0.042, x, 0.82 + (i === 3 ? 0.045 : 0), z, 'lac', c, { lm: 'dot', n: 14 })); };

  const sets = {
    // ============================================================ after the reel: olive, rust, walnut, orange glass
    loft: {
      living() {
        set({ layer: 'ceil', f: 0 }, () => { for (const z of [9.42, 10.3, 11.62, 12.72]) beam(z); });
        set({ layer: 'furn', f: 0 }, () => {
          rug(S.rugs.living, 2.5, 3.3, 1.92, 0, 10.98);
          at(2.76, 0, 11.0, -PI / 2, () => { sectional(2.66, 0.98, 1.66, 'velvet', '@sofa'); pillow(-0.92, 0.66, -0.1, 0.46, 0.2, 'weave', '#b9a678'); pillow(-0.6, 0.63, -0.02, 0.38, -0.1, 'velvet', '@accent2'); pillow(0.86, 0.66, -0.1, 0.46, -0.2, 'weave', '#c7b98c'); });
          // oval glass table on curved walnut blades
          at(1.42, 0, 10.42, 0, () => { tube(oval(0.4, 0.62).map(([a, b]) => [a, 0.375, b]), 0.034, 'wood', '@wood', { closed: 1, seg: 72, n: 10 }); disc(0.375, 0.595, 0.012, 0.378, 'pane', '#d6e6de', { lm: 'dot', thin: 1 }); for (let i = 0; i < 3; i++) at(0, 0, 0, (i * 2 * PI) / 3 + 0.5, () => tube([[0, 0.34, 0.37], [0, 0.12, 0.33], [0, 0.03, 0.1], [0, 0.17, -0.08]], 0.024, 'wood', '@wood', { seg: 18 })); disc(0.27, 0.42, 0.014, 0.14, 'wood', '@wood'); box(0.24, 0.03, 0.31, 0.05, 0.39, 0.22, 'matte', '#efe4cf', { lm: 'dot' }); box(0.2, 0.025, 0.27, 0.05, 0.42, 0.22, 'matte', '@accent', { lm: 'dot' }); photo(0, 0.15, 0.115, -0.21, 0.39, 0.09, PI / 2 + 0.15, '@wooddark'); plant(-0.08, 0.39, -0.2, 0.34, { free: 1, seed: 52, pr: 0.075, ph: 0.12, n: 20, leaf: 0.17, pot: '#d9a23f' }); solid(-0.42, 0.42, -0.64, 0.64, 0, 0.4); });
          at(1.2, 0, 9.42, 0.5, () => lounge('leather', '@armchair', 'chrome', '#ffffff'));
          // walnut cabinet with a record player and speakers
          at(XL, 0, 10.95, PI / 2, () => { console_(2.2, 0.46, 0.42, 0.2, '@wood', 4, 'wood', '@wood'); for (const x of [-0.83, -0.27, 0.27, 0.83]) ball(0.014, x + (x < 0 ? 0.18 : -0.18), 0.43, 0.435, 'metal', '@brass', { lm: 'dot', n: 10 }); at(-0.48, 0.66, 0.21, 0, () => { box(0.46, 0.09, 0.36, 0, 0, 0, 'wood', '@wooddark', { r: 0.006 }); cyl(0.15, 0.014, -0.05, 0.092, 0, 'gloss', '#17181a', { n: 40 }); cyl(0.05, 0.004, -0.05, 0.106, 0, 'matte', '@accent', { n: 24, lm: 'dot' }); rod([0.17, 0.12, -0.12], [0.05, 0.115, 0.08], 0.005, 'chrome', '#ffffff', { lm: 'dot' }); cyl(0.02, 0.04, 0.17, 0.09, -0.12, 'chrome', '#ffffff', { lm: 'dot', n: 14 }); }); for (const x of [-0.95, 0.95]) { box(0.2, 0.36, 0.24, x, 0.66, 0.17, 'wood', '@wood', { r: 0.006 }); box(0.17, 0.32, 0.01, x, 0.68, 0.293, 'fabric', '#2a2623'); } photo(1, 0.14, 0.19, 0.03, 0.66, 0.16, 0.08, '@wooddark'); photo(2, 0.15, 0.115, 0.23, 0.66, 0.25, -0.12, '@brass', 'metal'); turned([[0.001, 0], [0.075, 0], [0.07, 0.03], [0.018, 0.05], [0.016, 0.2]], 0.52, 0.66, 0.2, 'metal', '@brass', { n: 24 }); { const g = new THREE.SphereGeometry(0.125, 28, 12, 0, PI * 2, 0, PI / 2); g.translate(0.52, 0.84, 0.2); put(g, 'glow', '@accent', { noocc: 1, lm: 'dot', two: 1 }); lamp(0.52, 0.87, 0.2, { c: [1, 0.6, 0.34], I: 0.8, r: 0.05, omni: 0.45 }); } });
          // arched floor lamp
          at(3.12, 0, 9.3, 0, () => { cyl(0.16, 0.035, 0, 0, 0, 'stone', '#efe8da', { n: 32 }); tube([[0, 0.03, 0], [0, 1.2, 0], [-0.08, 1.7, 0.1], [-0.34, 1.86, 0.4], [-0.52, 1.72, 0.62]], 0.011, 'chrome', '#ffffff', { seg: 40 }); globe(-0.52, 1.6, 0.62, 0.13, '@accent', 1.5); solid(-0.16, 0.16, -0.16, 0.16, 0, 1.6); });
          plant(0.46, 0, 12.92, 1.95, { seed: 5, pr: 0.2, ph: 0.34, n: 46, leaf: 0.42, pot: '@clay', b: [0.09, 9, 9, 13.22] });
        });
        picture(S.art.dining, 1.4, 0.8, XL, 1.3, 10.95, PI / 2, '@woodlight');
      },
      dining() {
        set({ layer: 'furn', f: 0 }, () => at(1.94, 0, 7.91, 0, () => { longTop('@wood'); for (const s of [-1, 1]) { rod([s * 0.62, 0.715, 0], [s * 0.62, 0.05, 0], 0.05, 'wood', '@wood', { r2: 0.035 }); for (const t of [-1, 1]) rod([s * 0.62, 0.09, 0], [s * 0.66, 0.012, t * 0.36], 0.026, 'wood', '@wood', { r2: 0.016 }); } rod([-0.62, 0.3, 0], [0.62, 0.3, 0], 0.02, 'wood', '@wood'); laid('#dcc79c', '#f1e9d8', '@dust', () => { vase(-0.12, 0.757, 0, 0.24, '@accent2'); stems(-0.12, 0.96, 0, 9, 0.42, 44, '#7f8f58', 0.06); fruit(); }); seats(() => caneChair('@wooddark', 'leather', '#2a2623')); }));
        set({ layer: 'ceil', f: 0 }, () => { for (const [x, y, z, r, c] of [[1.3, 2.0, 7.84, 0.15, '@accent'], [1.96, 1.78, 8.0, 0.18, '@accent'], [2.58, 2.12, 7.86, 0.13, '#efc27a']]) { cord(x, y + r, z); globe(x, y, z, r, c, 1.35); } beam(8.62); beam(7.12); });
        // record sleeves on two ledges
        set({ layer: 'high', f: 0 }, () => at(XL, 0, 7.85, PI / 2, () => [1.08, 1.6].forEach((y, j) => { box(1.45, 0.02, 0.1, 0, y, 0.05, 'wood', '@wooddark'); box(1.45, 0.035, 0.012, 0, y + 0.02, 0.095, 'wood', '@wooddark'); for (let i = 0; i < 4; i++) at(-0.52 + i * 0.35, y + 0.022, 0.07, 0, () => box(0.31, 0.31, 0.006, 0, 0, 0, 'sleeve' + ((i + j * 3) % 4), '#ffffff', { fit: 1 }), -0.12); })));
      },
    },

    // ============================================================ low, pale and quiet
    japandi: {
      living() {
        set({ layer: 'shell', f: 0 }, () => { slab(XL, XL + 0.02, 0, CEIL0, 9.25, 12.75, 'wood', '@feature', { d: 0.6 }); for (let i = 0; i < 7; i++) slab(XL + 0.02, XL + 0.036, 0, CEIL0, 9.255 + i * 0.5, 9.745 + i * 0.5, 'wood', '@feature', { d: 0.6, uvo: i * 0.37 }); });
        set({ layer: 'furn', f: 0 }, () => {
          rug(S.rugs.living, 2.5, 3.2, 1.95, 0, 11.0);
          // platform sofa: timber deck, loose cushions
          at(2.8, 0, 11.0, -PI / 2, () => { box(2.9, 0.07, 0.95, 0, 0.16, 0, 'wood', '@wood', { r: 0.012 }); for (const x of [-1.2, 1.2]) box(0.07, 0.16, 0.8, x, 0, 0, 'wood', '@wood', { r: 0.006 }); box(2.9, 0.34, 0.035, 0, 0.23, -0.455, 'wood', '@wood', { r: 0.008 }); for (let i = 0; i < 2; i++) { cush(1.13, 0.2, 0.84, -0.88 + i * 1.14, 0.23, 0.02, 'weave', '@sofa', { r: 0.055, crown: 0.02, k: 6, wr: 0.002, seed: i + 3 }); at(-0.88 + i * 1.14, 0.42, -0.31, 0, () => cush(1.1, 0.38, 0.19, 0, 0, 0, 'weave', '@sofa', { r: 0.075, crown: 0.008, k: 6, wr: 0.004, seed: i + 6 }), -0.2); } pillow(-1.18, 0.63, -0.1, 0.42, 0.15, 'weave', '#4a4540'); pillow(0.55, 0.62, -0.1, 0.4, -0.12, 'weave', '@accent2'); vase(1.17, 0.23, 0.12, 0.24, '#4a4540', 'matte'); box(0.24, 0.025, 0.18, 1.16, 0.23, -0.22, 'matte', '#efe8da', { lm: 'dot' }); solid(-1.45, 1.45, -0.48, 0.48, 0, 0.7); });
          // two drum tables
          at(1.62, 0, 10.7, 0, () => { cyl(0.42, 0.3, 0, 0, 0, 'wood', '@wood', { n: 48 }); turned([[0.001, 0], [0.1, 0], [0.15, 0.05], [0.14, 0.05], [0.09, 0.012], [0.001, 0.012]], 0.08, 0.3, 0.06, 'ceramic', '#4a4540'); box(0.2, 0.02, 0.15, -0.16, 0.3, -0.12, 'matte', '#d9cbb5', { lm: 'dot' }); photo(2, 0.15, 0.115, -0.15, 0.3, 0.17, PI / 2 - 0.1, '@wooddark'); solid(-0.42, 0.42, -0.42, 0.42, 0, 0.32); }); at(1.42, 0, 11.45, 0, () => { cyl(0.29, 0.38, 0, 0, 0, 'wood', '@wooddark', { n: 40 }); cyl(0.045, 0.07, 0.05, 0.38, 0, 'ceramic', '#efe8da', { n: 20 }); cyl(0.045, 0.07, -0.08, 0.38, 0.07, 'ceramic', '#b98b6d', { n: 20 }); solid(-0.29, 0.29, -0.29, 0.29, 0, 0.4); });
          at(1.05, 0, 12.55, 2.4, () => { slingChair('weave', '@armchair'); });
          // long low bench under the screen
          at(XL + 0.036, 0, 11.0, PI / 2, () => { box(3.3, 0.05, 0.4, 0, 0.3, 0.2, 'wood', '@wood', { r: 0.006 }); box(1.3, 0.24, 0.36, -0.9, 0.05, 0.19, 'wood', '@wood', { r: 0.006 }); for (let i = 0; i < 2; i++) box(0.63, 0.2, 0.012, -1.22 + i * 0.65, 0.07, 0.375, 'wood', '@wood', { r: 0.003 }); media(0.52, 1.2); box(0.42, 0.012, 0.18, 0, 0.35, 0.16, 'metal', BLACK); box(0.05, 0.2, 0.03, 0, 0.35, 0.09, 'metal', BLACK, { lm: 'dot' }); vase(1.2, 0.35, 0.2, 0.36, '#cdbfa8', 'matte'); { const q = [[0, 0, 0], [0.05, 0.3, 0.02], [-0.08, 0.62, 0.05], [0.12, 0.95, 0.04]]; at(1.2, 0.68, 0.2, 0, () => { tube(q, 0.007, 'wood', '@wooddark', { seg: 14, n: 6 }); rod([-0.03, 0.44, 0.03], [-0.28, 0.72, 0.09], 0.005, 'wood', '@wooddark', { lm: 'dot', n: 6 }); for (const [x, y, z] of [[-0.28, 0.72, 0.09], [0.12, 0.95, 0.04], [0.02, 0.76, 0.05], [-0.16, 0.58, 0.06]]) stems(x, y - 0.02, z, 2, 0.12, Math.round(y * 90), '#8f9a74', 0.05); }); } vase(1.45, 0.35, 0.2, 0.16, '#4a4540', 'matte'); photo(3, 0.16, 0.21, -1.12, 0.35, 0.17, 0.1, '@wooddark'); photo(0, 0.17, 0.13, -0.9, 0.35, 0.24, -0.08, '@wood'); solid(-1.65, 1.65, 0, 0.42, 0, 0.7); });
          // paper floor lantern
          at(3.3, 0, 9.42, 0, () => { cyl(0.13, 0.02, 0, 0, 0, 'wood', '@wooddark', { lm: 'dot' }); turned([[0.1, 0.03], [0.17, 0.12], [0.19, 0.4], [0.18, 0.75], [0.1, 0.92]], 0, 0, 0, 'glow', '#dcc7a4', { noocc: 1, lm: 'dot', two: 1, n: 28 }); for (let i = 0; i < 9; i++) { const y = 0.12 + i * 0.088, g = new THREE.TorusGeometry(0.17 + 0.021 * Math.sin(((y - 0.12) / 0.72) * PI), 0.0028, 4, 36); g.rotateX(PI / 2); g.translate(0, y, 0); put(g, 'matte', '#b39c77', { lm: 'dot', noocc: 1 }); } lamp(0, 0.5, 0, { c: [1, 0.8, 0.58], I: 1.5, r: 0.07, omni: 0.45 }); solid(-0.19, 0.19, -0.19, 0.19, 0, 0.95); });
          plant(0.46, 0, 9.0, 1.7, { seed: 61, pr: 0.17, ph: 0.3, n: 26, leaf: 0.2, pot: '#4a4540', b: [0.09, 9, 8.75, 13.2] });
        });
      },
      dining() {
        set({ layer: 'furn', f: 0 }, () => at(1.94, 0, 7.91, 0, () => { box(2.4, 0.045, 1.0, 0, 0.705, 0, 'wood', '@wood', { r: 0.014, s: 2 }); for (const s of [-1, 1]) box(0.06, 0.7, 0.78, s * 0.98, 0, 0, 'wood', '@wood', { r: 0.01 }); box(1.9, 0.09, 0.03, 0, 0.6, 0, 'wood', '@wood'); laid('#e9dfcc', '#efe8da', '#b7b0a0', () => { vase(-0.1, 0.757, 0, 0.22, '#4a4540', 'matte'); stems(-0.1, 0.94, 0, 6, 0.5, 47, '#9aa07a', 0.035); }); seats(() => chair('@wooddark', '#d9cbb5')); }));
        set({ layer: 'ceil', f: 0 }, () => { cord(1.94, 2.2, 7.91); const y = 1.92; { const g = new THREE.SphereGeometry(0.32, 36, 18); g.scale(1, 0.86, 1); g.translate(1.94, y, 7.91); put(g, 'glow', '#fff1dc', { noocc: 1, lm: 'dot' }); } for (let i = 1; i < 10; i++) { const a = (i / 10) * PI, r = Math.sin(a) * 0.323; const g = new THREE.TorusGeometry(r, 0.0022, 4, 40); g.rotateX(PI / 2); g.translate(1.94, y + Math.cos(a) * 0.276, 7.91); put(g, 'matte', '#cdbfa3', { lm: 'dot', noocc: 1 }); } lamp(1.94, y, 7.91, { c: [1, 0.82, 0.62], I: 4.2, r: 0.1, omni: 0.45 }); });
        picture(S.art.kitchen, 0.8, 1.0, XL, 1.05, 7.91, PI / 2);
      },
    },

    // ============================================================ patterned tiles, teak and cane
    straits: {
      living() {
        set({ layer: 'shell', f: 0 }, () => { // painted panelling with an arch behind the screen
          const c = '@feature'; slab(XL, XL + 0.018, 0, 1.16, 9.0, 13.2, 'lac', c); slab(XL, XL + 0.045, 1.16, 1.2, 9.0, 13.2, 'lac', c); slab(XL, XL + 0.03, 0, 0.14, 9.0, 13.2, 'lac', c); for (let i = 0; i < 9; i++) { const a = 9.05 + i * 0.465; for (const [y0, y1, z0, z1] of [[0.24, 0.255, a, a + 0.38], [1.06, 1.075, a, a + 0.38], [0.255, 1.06, a, a + 0.015], [0.255, 1.06, a + 0.365, a + 0.38]]) slab(XL + 0.018, XL + 0.027, y0, y1, z0, z1, 'lac', c, { d: 0.4 }); }
          const s = new THREE.Shape(); s.moveTo(-0.84, 0); s.lineTo(-0.84, 0.4); s.absarc(0, 0.4, 0.84, PI, 0, true); s.lineTo(0.84, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 28 }); g.rotateY(PI / 2); g.translate(XL, 1.2, 10.97); put(g, 'lac', c);
        });
        set({ layer: 'floor', f: 0 }, () => { slab(0.42, 3.62, 0, 0.004, 9.15, 13.05, 'tileP', '#ffffff', { skip: [3] }); for (const [a, b, c, d] of [[0.34, 0.42, 9.07, 13.13], [3.62, 3.7, 9.07, 13.13], [0.42, 3.62, 9.07, 9.15], [0.42, 3.62, 13.05, 13.13]]) slab(a, b, 0, 0.004, c, d, 'tileF', '#2f7368', { skip: [3] }); });
        set({ layer: 'furn', f: 0 }, () => {
          // teak and cane settee
          at(2.86, 0, 11.0, -PI / 2, () => { const w = 2.3, d = 0.82; box(w, 0.06, d, 0, 0.27, 0, 'wood', '@wood', { r: 0.012 }); each([-w / 2 + 0.05, w / 2 - 0.05], [-d / 2 + 0.05, d / 2 - 0.05], (x, z) => turned([[0.018, 0], [0.03, 0.05], [0.02, 0.09], [0.034, 0.2], [0.03, 0.28]], x, 0, z, 'wood', '@wood', { n: 14, lm: 'dot' })); for (const s of [-1, 1]) { box(0.05, 0.05, d, s * (w / 2 - 0.025), 0.62, 0, 'wood', '@wood', { r: 0.014, grain: 1 }); box(0.016, 0.28, d - 0.12, s * (w / 2 - 0.025), 0.335, 0, 'cane', '#dcb987'); for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) box(0.045, 0.3, 0.045, s * (w / 2 - 0.025), 0.33, z, 'wood', '@wood', { r: 0.008 }); }
            at(0, 0.33, -d / 2 + 0.05, 0, () => { box(w, 0.055, 0.045, 0, 0.5, 0, 'wood', '@wood', { r: 0.014 }); for (const x of [-w / 2 + 0.025, -0.38, 0.38, w / 2 - 0.025]) box(0.045, 0.5, 0.04, x, 0, 0, 'wood', '@wood', { r: 0.006 }); for (const [x, ww] of [[-0.755, 0.7], [0, 0.72], [0.755, 0.7]]) box(ww, 0.46, 0.014, x, 0.03, 0, 'cane', '#dcb987'); }, -0.12);
            for (let i = 0; i < 3; i++) cush(0.72, 0.15, 0.7, -0.73 + i * 0.73, 0.33, 0.04, 'fabric', '@sofa', { r: 0.05, crown: 0.02, k: 5, wr: 0.002, seed: i + 2 }); pillow(-0.88, 0.67, -0.16, 0.42, 0.1, 'velvet', '@accent'); pillow(-0.55, 0.64, -0.1, 0.36, -0.08, 'weave', '@accent2'); pillow(0.88, 0.67, -0.16, 0.42, -0.1, 'velvet', '@navy'); pillow(0.55, 0.64, -0.1, 0.36, 0.06, 'weave', '@dust'); solid(-w / 2, w / 2, -d / 2, d / 2, 0, 0.8); });
          // round marble table on a turned base
          at(1.72, 0, 11.0, 0, () => { cyl(0.46, 0.028, 0, 0.4, 0, 'stone', '#f3efe6', { n: 48 }); cyl(0.47, 0.03, 0, 0.37, 0, 'wood', '@wood', { n: 48 }); turned([[0.05, 0.05], [0.09, 0.1], [0.045, 0.16], [0.1, 0.25], [0.05, 0.32], [0.16, 0.37]], 0, 0, 0, 'wood', '@wood', { n: 28 }); for (let i = 0; i < 4; i++) at(0, 0, 0, (i * PI) / 2 + PI / 4, () => tube([[0, 0.12, 0.06], [0, 0.09, 0.2], [0, 0.02, 0.31]], 0.02, 'wood', '@wood', { seg: 10 })); vase(0.05, 0.428, -0.1, 0.24, '#24566b'); stems(0.05, 0.63, -0.1, 7, 0.3, 21, '#6f9a68', 0.07); for (const [x, z] of [[-0.16, 0.12], [0.16, 0.18]]) { cyl(0.05, 0.008, x, 0.428, z, 'ceramic', '#d9788a', { n: 22, top: 0.06, lm: 'dot' }); cyl(0.026, 0.045, x, 0.436, z, 'ceramic', '#f3ecdc', { n: 18, top: 0.036, lm: 'dot' }); } photo(1, 0.11, 0.15, -0.26, 0.428, -0.12, PI / 2 + 0.15, '@brass', 'metal'); solid(-0.46, 0.46, -0.46, 0.46, 0, 0.42); });
          at(1.18, 0, 12.48, 2.35, () => { slingChair('cane', '@armchair'); pillow(0, 0.58, -0.22, 0.36, 0, 'velvet', '@accent', 0.4); });
          at(XL + 0.045, 0, 10.97, PI / 2, () => { console_(2.1, 0.44, 0.4, 0.16, '@wood', 4, 'cane', '#dcb987'); media(0.98, 1.18); vase(-0.86, 0.6, 0.2, 0.32, '#2f827b'); vase(0.84, 0.6, 0.22, 0.24, '#d9788a'); vase(0.62, 0.6, 0.2, 0.16, '#f3ecdc'); photo(3, 0.15, 0.2, -0.46, 0.6, 0.16, 0.1, '@wooddark'); photo(0, 0.17, 0.13, -0.24, 0.6, 0.24, -0.06, '@brass', 'metal'); });
          at(3.4, 0, 9.28, 0, () => { cyl(0.15, 0.03, 0, 0, 0, 'wood', '@wood', { n: 28 }); turned([[0.02, 0.03], [0.03, 0.4], [0.016, 0.7], [0.028, 1.0], [0.012, 1.36]], 0, 0, 0, 'wood', '@wood', { n: 16 }); turned([[0.23, 1.32], [0.2, 1.44], [0.12, 1.6]], 0, 0, 0, 'glow', '#e3cba0', { noocc: 1, lm: 'dot', two: 1, n: 28 }); lamp(0, 1.44, 0, { c: [1, 0.8, 0.56], I: 1.7, r: 0.07, omni: 0.45 }); solid(-0.15, 0.09, -0.15, 0.15, 0, 1.5); });
          plant(0.5, 0, 12.92, 1.9, { kind: 'palm', seed: 8, pr: 0.2, ph: 0.34, pot: '#2f827b', b: [0.09, 9, 9, 13.22] }); plant(0.44, 0, 8.98, 1.1, { seed: 71, pr: 0.17, ph: 0.3, n: 28, leaf: 0.26, pot: '#d9788a', b: [0.09, 9, 8.7, 13.2] });
        });
      },
      dining() {
        set({ layer: 'floor', f: 0 }, () => { slab(0.5, 3.38, 0, 0.004, 6.92, 8.9, 'tileP', '#ffffff', { skip: [3] }); });
        set({ layer: 'furn', f: 0 }, () => at(1.94, 0, 7.91, 0, () => { box(2.36, 0.03, 0.96, 0, 0.72, 0, 'stone', '#f3efe6', { r: 0.008 }); box(2.4, 0.05, 1.0, 0, 0.668, 0, 'wood', '@wood', { r: 0.012 }); each([-0.98, 0.98], [-0.36, 0.36], (x, z) => turned([[0.022, 0], [0.036, 0.06], [0.024, 0.12], [0.044, 0.34], [0.03, 0.5], [0.05, 0.56], [0.045, 0.67]], x, 0, z, 'wood', '@wood', { n: 18 })); laid(null, '#f5f0e4', '@dust', () => { vase(-0.12, 0.757, 0, 0.26, '#d9788a'); stems(-0.12, 0.98, 0, 10, 0.38, 44, '#6f9a68', 0.08); fruit(); }); seats(() => caneChair('@wood', 'cane', '#dcb987')); }));
        set({ layer: 'ceil', f: 0 }, () => { for (const x of [1.3, 2.58]) { cord(x, 2.14, 7.91); turned([[0.05, 2.16], [0.13, 2.1], [0.23, 1.95], [0.26, 1.82]], x, 0, 7.91, 'cane', '#d9b078', { n: 32, two: 1, noocc: 1 }); ball(0.045, x, 1.95, 7.91, 'glow', '#ffe2b8', { lm: 'dot', noocc: 1 }); lights.push({ p: [x, 1.9, 7.91], d: [0, -1, 0], c: [1, 0.83, 0.6], I: 2.4, r: 0.05, k: 1 }); lamp(x, 1.98, 7.91, { c: [1, 0.8, 0.55], I: 0.7, r: 0.05, omni: 0.45 }); } });
        picture(S.art.kitchen, 0.72, 0.96, XL, 1.05, 7.91, PI / 2, '@wooddark');
      },
    },

    // ============================================================ brick, concrete, black steel, tan leather
    industrial: {
      living() {
        set({ layer: 'shell', f: 0 }, () => slab(XL, XL + 0.03, 0, CEIL0, 8.95, 13.285, 'brick', '@feature'));
        set({ layer: 'ceil', f: 0 }, () => { for (const x of [0.75, 3.35]) { slab(x - 0.02, x + 0.02, CEIL0 - 0.05, CEIL0 - 0.012, 9.1, 12.9, 'metal', BLACK, { d: 0.4 }); for (const z of [9.5, 10.6, 11.7, 12.6]) at(x, CEIL0 - 0.08, z, 0, () => { cyl(0.035, 0.12, 0, -0.1, 0, 'metal', BLACK, { lm: 'dot', n: 16 }); cyl(0.028, 0.004, 0, -0.103, 0, 'glow', '#ffe2b8', { lm: 'dot', noocc: 1, n: 14 }); }, 0, x < 2 ? -0.35 : 0.35); } });
        set({ layer: 'furn', f: 0 }, () => {
          rug(S.rugs.living, 2.4, 3.3, 1.95, 0, 10.98);
          at(2.8, 0, 11.0, -PI / 2, () => { const w = 2.5, d = 0.9, m = 'leather', c = '@sofa'; for (const s of [-1, 1]) { const x = s * (w / 2 - 0.02); for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) box(0.028, 0.56, 0.028, x, 0, z, 'metal', BLACK, { lm: 'dot' }); for (const y of [0, 0.545]) box(0.028, 0.028, d - 0.03, x, y, 0, 'metal', BLACK, { lm: 'dot' }); cush(0.13, 0.36, d - 0.1, s * (w / 2 - 0.105), 0.24, 0, m, c, { r: 0.05, crown: 0.01, k: 3 }); } box(w - 0.06, 0.035, d - 0.08, 0, 0.17, 0, 'metal', BLACK); cush(w - 0.34, 0.12, d - 0.1, 0, 0.2, 0, m, c, { r: 0.035, crown: 0, k: 3 }); for (let i = 0; i < 3; i++) { const cw = (w - 0.36) / 3, x = -(w - 0.36) / 2 + cw * (i + 0.5); at(x, 0.32, 0.07, 0, () => tufted(cw - 0.012, d - 0.24, 0.13, 3, 3, m, c)); at(x, 0.42, -0.24, 0, () => { for (let a = 0; a < 3; a++) for (let e = 0; e < 2; e++) cush(cw / 3 - 0.002, 0.225, 0.15, -cw / 2 + (cw / 3) * (a + 0.5), e * 0.22, 0, m, c, { r: 0.04, crown: 0.006, k: 2, d: 0.8 }); }, -0.17); } pillow(-0.84, 0.64, -0.06, 0.42, 0.14, 'weave', '#5d6468'); pillow(0.86, 0.64, -0.06, 0.42, -0.14, 'weave', '#d9d3c7'); solid(-w / 2, w / 2, -d / 2, d / 2, 0, 0.8); });
          // plank table on steel hoops
          at(1.58, 0, 11.0, 0, () => { for (let i = 0; i < 4; i++) box(0.158, 0.05, 1.18, -0.2415 + i * 0.161, 0.34, 0, 'wood', i % 2 ? '@wood' : '@woodlight', { r: 0.005, grain: 1, uvo: i * 0.31 }); for (const z of [-0.45, 0.45]) { box(0.56, 0.03, 0.035, 0, 0, z, 'metal', BLACK); box(0.56, 0.03, 0.035, 0, 0.31, z, 'metal', BLACK); for (const x of [-0.265, 0.265]) box(0.03, 0.28, 0.035, x, 0.03, z, 'metal', BLACK, { lm: 'dot' }); } box(0.26, 0.03, 0.34, 0.06, 0.39, 0.25, 'matte', '#3f4243', { lm: 'dot' }); box(0.22, 0.026, 0.3, 0.06, 0.42, 0.26, 'matte', '@accent', { lm: 'dot' }); photo(2, 0.16, 0.12, -0.13, 0.39, 0.0, PI / 2 + 0.1, BLACK, 'metal'); cyl(0.05, 0.1, -0.06, 0.39, -0.24, 'pane', '#dfe6e4', { lm: 'dot', thin: 1, n: 18 }); cyl(0.036, 0.05, -0.06, 0.392, -0.24, 'glow', '#efdcc0', { lm: 'dot', n: 14, candle: 1 }); solid(-0.32, 0.32, -0.6, 0.6, 0, 0.4); });
          at(1.1, 0, 12.5, 2.35, () => lounge('leather', '@armchair', 'metal', BLACK));
          at(XL + 0.03, 0, 10.97, PI / 2, () => { console_(1.9, 0.36, 0.4, 0.18, '@wooddark', 3, 'metal', '#4a4b4b', { leg: 'metal', legTint: BLACK }); media(0.84, 1.28); box(0.5, 0.012, 0.2, 0, 0.54, 0.18, 'metal', BLACK); box(0.06, 0.32, 0.03, 0, 0.54, 0.08, 'metal', BLACK, { lm: 'dot' }); at(-0.7, 0.54, 0.2, 0, () => books(0.32, 0, 0, 5, 0.22)); vase(0.74, 0.54, 0.2, 0.26, '#3f4243', 'matte'); photo(1, 0.13, 0.175, 0.46, 0.54, 0.24, -0.12, BLACK, 'metal'); });
          // pipe shelves
          at(XL + 0.03, 0, 9.42, PI / 2, () => { for (const x of [-0.38, 0.38]) { rod([x, 0, 0.26], [x, 2.05, 0.26], 0.014, 'metal', BLACK, { lm: 'dot' }); rod([x, 2.05, 0.26], [x, 2.05, 0.01], 0.014, 'metal', BLACK, { lm: 'dot' }); for (const y of [0.35, 0.85, 1.35, 1.85]) rod([x, y - 0.018, 0.26], [x, y - 0.018, 0.01], 0.011, 'metal', BLACK, { lm: 'dot' }); } for (const y of [0.35, 0.85, 1.35, 1.85]) box(0.92, 0.03, 0.28, 0, y, 0.15, 'wood', '@wood', { r: 0.004 }); at(-0.12, 0.38, 0.15, 0, () => books(0.56, 0, 0, 91, 0.26)); at(0.14, 0.88, 0.15, 0, () => books(0.5, 0, 0, 97, 0.25)); vase(-0.3, 0.88, 0.15, 0.22, '#b9552c', 'matte'); plant(-0.24, 1.38, 0.15, 0.36, { free: 1, seed: 37, pr: 0.07, ph: 0.11, n: 20, leaf: 0.15, pot: '#d9d3c7' }); box(0.2, 0.22, 0.14, 0.2, 1.38, 0.14, 'metal', '#3f4243', { r: 0.01 }); at(0, 1.88, 0.15, 0, () => books(0.6, 0, 0, 103, 0.24)); solid(-0.46, 0.46, 0, 0.3, 0, 1.9); });
          // tripod lamp
          at(3.36, 0, 9.36, 0, () => { for (let i = 0; i < 3; i++) at(0, 0, 0, (i * 2 * PI) / 3, () => rod([0, 0, 0.26], [0, 1.28, 0.02], 0.012, 'wood', '@wood', { lm: 'dot' })); cyl(0.03, 0.06, 0, 1.26, 0, 'metal', BLACK, { lm: 'dot' }); { const g = new THREE.CylinderGeometry(0.2, 0.22, 0.24, 36, 1, true); g.translate(0, 1.46, 0); put(g, 'metal', '#34322f', { two: 1, noocc: 1 }); cyl(0.195, 0.004, 0, 1.36, 0, 'glow', '#ffe4bd', { lm: 'dot', noocc: 1 }); cyl(0.19, 0.004, 0, 1.56, 0, 'glow', '#ffe4bd', { lm: 'dot', noocc: 1 }); } lamp(0, 1.46, 0, { c: [1, 0.78, 0.54], I: 1.7, r: 0.07, omni: 0.45 }); solid(-0.2, 0.12, -0.2, 0.2, 0, 1.5); });
          plant(0.46, 0, 12.95, 1.7, { seed: 5, pr: 0.19, ph: 0.34, n: 40, leaf: 0.32, pot: '#4a4b4b', b: [0.13, 9, 9, 13.22] });
        });
      },
      dining() {
        set({ layer: 'furn', f: 0 }, () => at(1.94, 0, 7.91, 0, () => { for (let i = 0; i < 5; i++) box(2.4, 0.05, 0.196, 0, 0.7, -0.4 + i * 0.2, 'wood', i % 2 ? '@wood' : '@woodlight', { r: 0.006, uvo: i * 0.43 }); for (const s of [-1, 1]) { const x = s * 0.92; for (const z of [-0.38, 0.38]) box(0.05, 0.68, 0.05, x, 0.02, z, 'metal', BLACK); box(0.05, 0.04, 0.81, x, 0, 0, 'metal', BLACK); box(0.05, 0.04, 0.81, x, 0.66, 0, 'metal', BLACK); } laid(null, '#e6e2da', '@dust', () => { vase(-0.12, 0.757, 0, 0.26, '#4a4b4b', 'matte'); stems(-0.12, 0.98, 0, 9, 0.4, 44, '#8ba06f', 0.05); fruit(); }); seats(() => metalChair(BLACK)); }));
        set({ layer: 'ceil', f: 0 }, () => { rod([1.05, CEIL0 - 0.35, 7.91], [2.83, CEIL0 - 0.35, 7.91], 0.014, 'metal', BLACK); for (const x of [1.24, 2.64]) cyl(0.008, 0.35, x, CEIL0 - 0.35, 7.91, 'metal', BLACK, { lm: 'dot', n: 8 }); for (const x of [1.24, 1.94, 2.64]) { cyl(0.004, 0.62, x, CEIL0 - 0.97, 7.91, 'metal', BLACK, { lm: 'dot', n: 6 }); const y = CEIL0 - 1.2; turned([[0.035, 0.26], [0.045, 0.18], [0.17, 0.06], [0.2, 0], [0.19, 0], [0.16, 0.055], [0.035, 0.17]], x, y, 7.91, 'metal', '#2b2a29', { n: 32 }); ball(0.045, x, y + 0.06, 7.91, 'glow', '#ffdba3', { lm: 'dot', noocc: 1 }); lights.push({ p: [x, y + 0.03, 7.91], d: [0, -1, 0], c: [1, 0.8, 0.56], I: 1.7, r: 0.04, k: 1 }); } });
        picture(S.art.dining, 0.95, 0.95, XL, 1.1, 7.85, PI / 2, BLACK);
      },
    },
  };
  return sets[S.set];
}
