// light.js: lamp colour temperature and CRI. The numbers in lamps.js come from modelled spectra (see lighting/spectra.py).
import { LAMPS } from './lamps.js';

export const LAMP = { k: 3000, cri: 95 }; // what the baked evening light stands for
const K = LAMPS.k, C = LAMPS.cri, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function spot(list, v, f = x => x) { v = clamp(v, list[0], list[list.length - 1]); let i = list.findIndex(x => x >= v); i = Math.max(1, i); return [i - 1, i, (f(v) - f(list[i - 1])) / (f(list[i]) - f(list[i - 1]))]; }
const mired = v => 1e6 / v, lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const white = k => { const [a, b, t] = spot(K, k, mired); return mix(LAMPS.white[a], LAMPS.white[b], t); };
// The eye gets used to most of a lamp's colour, so only part of the true shift is shown.
const SEEN = 0.42, BASE = [1, 0.86, 0.69];
export function tint(k) { const w = white(k), r = white(LAMP.k), t = w.map((v, i) => (v / r[i]) ** SEEN), s = lum(BASE) / lum(BASE.map((v, i) => v * t[i])); return t.map(v => v * s); }
export function rendering(k, cri) { // 3x3, row by row: surface colour in, surface colour under this lamp out
  const [a, b, t] = spot(K, k, mired), [c, d, u] = spot(C, cri), at = i => mix(LAMPS.m[i][c], LAMPS.m[i][d], u); return mix(at(a), at(b), t);
}
export function r9(k, cri) { const [a, b, t] = spot(K, k, mired), [c, d, u] = spot(C, cri), at = i => LAMPS.r9[i][c] + (LAMPS.r9[i][d] - LAMPS.r9[i][c]) * u; return Math.round(at(a) + (at(b) - at(a)) * t); }

const warmth = k => (k < 2450 ? 'candlelight' : k < 2850 ? 'soft and warm' : k < 3250 ? 'warm white' : k < 3750 ? 'neutral, a little warm' : k < 4500 ? 'neutral white' : k < 5600 ? 'daylight white' : 'cold daylight');
const fidelity = c => (c < 76 ? 'poor, reds turn brown' : c < 86 ? 'basic, reds look dull' : c < 93 ? 'good' : c < 97 ? 'very good' : 'close to perfect');
// starting points per room, from lighting makers' guides (listed on the Styles page)
export const ADVICE = { living: ['living room', 2700, 90], dining: ['dining area', 2700, 90], kitchen: ['kitchen', 3500, 90], family: ['family area', 2700, 90], master: ['master bedroom', 2700, 90], bed2: ['bedroom', 2700, 90], bed3: ['bedroom', 2700, 90], bed4: ['bedroom', 2700, 90], mbath: ['master bath', 3000, 95], bath2: ['bathroom', 3000, 95], bath3: ['bathroom', 3000, 95], bath4: ['bathroom', 3000, 95], entry: ['entrance', 3000, 80], stair: ['stairs', 3000, 80], yard: ['yard', 4000, 80], porch: ['car porch', 3000, 80] };
const CHIPS = [['Skin', '#c98f70'], ['Tomato', '#c0281f'], ['Rust', '#8a4630'], ['Timber', '#a9794f'], ['Leaf', '#4f7f3c'], ['Teal', '#2f7f7d'], ['Denim', '#3b5478']];
const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * clamp(v, 0, 1) ** (1 / 2.4) - 0.055));

const CSS = `.lk{display:grid;gap:2px;margin-top:14px}.lk:first-child{margin-top:0}.lk label{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:16px;font-weight:500}.lk output{font-weight:600;white-space:nowrap}.lk em{font-style:normal;font-size:15px;color:var(--soft)}
.lk input{appearance:none;-webkit-appearance:none;width:100%;height:44px;margin:0;background:none;cursor:pointer}.lk input::-webkit-slider-runnable-track{height:16px;border-radius:8px;background:var(--t);box-shadow:inset 0 0 0 1px #0000002e}.lk input::-moz-range-track{height:16px;border-radius:8px;background:var(--t)}
.lk input::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-7px;border-radius:50%;background:#fff;border:3px solid #1f3529;box-shadow:0 1px 5px #0006}.lk input::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:3px solid #1f3529}
.lk .n{position:relative;height:25px;margin:-6px 15px 0}.lk .n button{position:absolute;top:0;transform:translateX(-50%);padding:7px 1px 0;border:0;background:none;color:var(--soft);font:500 13px/1.2 Figtree,sans-serif;cursor:pointer}.lk .n button::before{content:"";position:absolute;left:50%;top:0;width:2px;height:6px;background:currentColor}.lk .n [aria-pressed=true]{color:var(--ink);font-weight:600}
.lc{display:flex;gap:4px;margin-top:14px}.lc span{flex:1;min-width:0;text-align:center;font-size:13px;color:var(--soft)}.lc i{display:block;height:21px}.lc i:first-child{border-radius:7px 7px 0 0}.lc i:nth-child(2){border-radius:0 0 7px 7px;margin-bottom:3px}
.ln{margin:8px 0 0!important;font-size:14px!important;line-height:1.4!important;color:var(--soft)}.lt{margin-top:10px;min-height:44px;padding:0 14px;border:2px solid var(--line);border-radius:10px;background:none;color:var(--ink);font:600 15px Figtree,sans-serif;cursor:pointer}.lt:hover{border-color:var(--ink)}`;
// Two notched sliders with a colour preview. Returns { set, room, day } to keep it in step with the page.
export function controls(box, start, onChange, toEvening) {
  if (!document.getElementById('lampcss')) { const s = document.createElement('style'); s.id = 'lampcss'; s.textContent = CSS; document.head.append(s); }
  const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, state = { ...start }; let room = null;
  // the Kelvin slider is spaced in mired (a million over Kelvin), because equal steps there look equal
  const row = (id, name, lo, hi, step, notches, near, f = x => x, g = x => x) => { const pos = v => (f(v) - f(lo)) / (f(hi) - f(lo)), at = p => Math.round(g(f(lo) + p * (f(hi) - f(lo))) / step) * step;
    const out = el('output'), say = el('em'), inp = el('input', { type: 'range', min: 0, max: 1, step: 'any', id: 'lamp-' + id, oninput: () => { const p = +inp.value, n = notches.find(q => Math.abs(pos(q) - p) <= near); put({ [id]: n ?? at(p) }); } }); inp.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); put({ [id]: clamp(state[id] + d * step * (id === 'k' ? 2 : 1), lo, hi) }); }); const marks = el('div', { className: 'n' });
    for (const n of notches) { const b = el('button', { type: 'button', textContent: n, onclick: () => put({ [id]: n }) }); b.style.left = pos(n) * 100 + '%'; b.dataset.n = n; b.setAttribute('aria-label', `${name} ${n}`); marks.append(b); }
    box.append(el('div', { className: 'lk' }, el('label', { htmlFor: 'lamp-' + id }, el('span', { textContent: name }), out), inp, marks, say)); return { out, say, inp, marks, pos };
  };
  const a = row('k', 'Colour temperature', 2200, 6500, 50, [2200, 2700, 3000, 3500, 4000, 5000, 6500], 0.025, mired, mired), b = row('cri', 'Colour rendering (CRI)', 70, 98, 1, C, 0.02);
  const chips = CHIPS.map(([n, hex]) => { const p = [el('i'), el('i')]; return { p, rgb: [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255)), node: el('span', {}, ...p, n) }; }); const strip = el('div', { className: 'lc' }, ...chips.map(c => c.node)); strip.setAttribute('aria-hidden', 'true');
  const note = el('p', { className: 'ln' }), use = el('button', { className: 'lt', type: 'button', onclick: () => { const r = ADVICE[room]; if (r) put({ k: r[1], cri: Math.max(r[2], 90) }); } }), night = el('button', { className: 'lt', type: 'button', textContent: 'Switch to evening', onclick: toEvening }), dn = el('p', { className: 'ln', textContent: 'Lamps barely show in daylight.' }); box.append(strip, note, use, dn, night);
  function draw() {
    a.inp.value = a.pos(state.k); b.inp.value = b.pos(state.cri); a.out.textContent = state.k + ' K'; a.say.textContent = warmth(state.k); b.out.textContent = 'Ra ' + state.cri; b.say.textContent = `${fidelity(state.cri)} (deep red, R9: ${String(r9(state.k, state.cri)).replace('-', '−')})`;
    a.inp.setAttribute('aria-valuetext', `${state.k} kelvin, ${warmth(state.k)}`); b.inp.setAttribute('aria-valuetext', `${state.cri}, ${fidelity(state.cri)}`);
    const css = c => `rgb(${c.map(gam).join(',')})`, T = tint(state.k).map((v, i) => v * BASE[i] / 0.9); a.inp.style.setProperty('--t', 'linear-gradient(90deg,' + [2200, 2700, 3000, 3500, 4000, 5000, 6500].map(k => css(tint(k).map((v, i) => clamp(v * BASE[i], 0, 1))) + ' ' + (a.pos(k) * 100).toFixed(0) + '%').join(',') + ')'); b.inp.style.setProperty('--t', 'linear-gradient(90deg,#8d7a6a,#b8623f 45%,#c9271a)');
    for (const [m, v] of [[a.marks, state.k], [b.marks, state.cri]]) for (const n of m.children) n.setAttribute('aria-pressed', +n.dataset.n === v);
    const M = rendering(state.k, state.cri); for (const c of chips) { const low = [0, 1, 2].map(i => M[i * 3] * c.rgb[0] + M[i * 3 + 1] * c.rgb[1] + M[i * 3 + 2] * c.rgb[2]); c.p[0].style.background = css(c.rgb.map((v, i) => v * T[i])); c.p[1].style.background = css(low.map((v, i) => Math.max(0, v) * T[i])); }
    const r = ADVICE[room]; note.textContent = 'Top half: perfect rendering. Bottom half: this lamp.' + (r ? ` For the ${r[0]}, guides suggest around ${r[1]} K.` : ''); use.hidden = !r; if (r) use.textContent = `Use ${r[1]} K, CRI ${Math.max(r[2], 90)}`;
  }
  function put(v) { Object.assign(state, v); draw(); onChange({ ...state }); }
  draw(); return { set: v => { Object.assign(state, v); draw(); }, room: id => { room = id; draw(); }, day: d => { dn.hidden = night.hidden = !d; } };
}
