// site.js: day and evening, the drawn floor plans, the room viewer and the embedded walkthrough.
import { FRONT, WALLS, DOORS, ROOMS } from './walkthrough/plan.js';
import { FURNITURE } from './assets/furniture.js';
import { musicLight } from './music.js';
import { STYLES } from './walkthrough/styles.js';

const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
let room = ROOMS.find(r => r.id === 'living'), eve = false, started = false;

// ---- day and evening
const theme = document.documentElement.dataset.theme;
function setLight(v) {
  eve = v; document.body.classList.toggle('evening', v); $('b-day').setAttribute('aria-pressed', !v); $('b-eve').setAttribute('aria-pressed', v); show(room); poster(); five(); musicLight(v); tellWalk();
}
$('b-day').addEventListener('click', () => setLight(false)); $('b-eve').addEventListener('click', () => setLight(true));

// the walkthrough has its own Evening button, so each side tells the other
const walk = () => $('stage').querySelector('iframe')?.contentWindow, tellWalk = () => walk()?.postMessage({ eve }, '*');
addEventListener('message', e => { if (!walk() || e.source !== walk()) return; if (e.data?.ready) tellWalk(); else if (typeof e.data?.eve === 'boolean' && e.data.eve !== eve) setLight(e.data.eve); });

// ---- floor plans
const LABEL = { entry: ['Entry'], stair: ['Stairs'], family: ['Family area'], master: ['Master', 'bedroom'], mbath: ['Master', 'bath'] };
for (const f of [0, 1]) {
  const fig = document.createElement('figure'), cap = document.createElement('figcaption'), h = (f ? 13.6 : FRONT + 0.05) + 0.1; fig.id = 'f' + f; cap.textContent = f ? 'First floor' : 'Ground floor'; fig.append(cap); $('floors').append(fig);
  const svg = el('svg', { viewBox: `-0.15 -0.1 6.4 ${h}`, role: 'group', 'aria-label': cap.textContent + ' plan' }, fig);
  const box = (x0, z0, x1, z1, c, p = svg) => el('rect', { x: x0, y: z0, width: x1 - x0, height: z1 - z0, class: c }, p);
  for (const r of ROOMS.filter(r => r.f === f)) {
    const g = el('g', { 'data-room': r.id, role: 'button', tabindex: 0, 'aria-label': 'Show ' + r.name.toLowerCase() }, svg); box(...r.r, 'r', g); if (r.more) box(...r.more, 'r', g);
    g.addEventListener('click', () => pick(r)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r); } });
  }
  for (const b of FURNITURE[f]) box(...b, 'fu');
  for (const w of WALLS.filter(w => w.f === f)) { // walls broken at openings; windows as thin lines
    const [x0, x1, z0, z1] = w.r, along = x1 - x0 > z1 - z0, seg = (a, b) => (along ? box(a, z0, b, z1, 'w') : box(x0, a, x1, b, 'w')); let s = along ? x0 : z0; const e = along ? x1 : z1;
    for (const [a, b, sill] of w.o || []) { seg(s, a); s = b; if (sill > 0 || b - a > 1.5) along ? (box(a, z0, b, z0 + 0.03, 'w'), box(a, z1 - 0.03, b, z1, 'w')) : (box(x0, a, x0 + 0.03, b, 'w'), box(x1 - 0.03, a, x1, b, 'w')); } seg(s, e);
  }
  for (const d of DOORS.filter(d => d.f === f)) { const [hx, hz] = d.at, a = [hx + d.c[0] * d.w, hz + d.c[1] * d.w], b = [hx + d.o[0] * d.w, hz + d.o[1] * d.w], cr = (a[0] - hx) * (b[1] - hz) - (a[1] - hz) * (b[0] - hx); el('path', { d: `M${a}A${d.w} ${d.w} 0 0 ${cr > 0 ? 1 : 0} ${b}L${hx} ${hz}`, class: 'fu' }, svg); }
  for (const r of ROOMS.filter(r => r.f === f)) { const L = LABEL[r.id] || [r.name], [x0, z0, x1, z1] = r.r; L.forEach((t, i) => (el('text', { x: (x0 + x1) / 2, y: (z0 + z1) / 2 + 0.14 + (i - (L.length - 1) / 2) * 0.46 }, svg).textContent = t)); }
}

// ---- room viewer
const ft = m => Math.round(m / 0.3048);
function show(r) {
  room = r; const w = r.r[2] - r.r[0], d = r.r[3] - r.r[1], src = `assets/${r.id}-${eve ? 'evening' : 'day'}.jpg`;
  $('rimg').src = src; $('rimg').alt = `${r.name} ${eve ? 'in the evening' : 'in daylight'}`; $('rname').textContent = r.name;
  $('rsize').textContent = r.size === null ? r.note || 'Depth is not on the plan; 6.1 m is assumed' : `${w.toFixed(1)} × ${d.toFixed(1)} m (${ft(w)} × ${ft(d)} ft)${r.open ? ', open plan' : ''}`;
  $('rfin').textContent = `Floor: ${r.floor.toLowerCase()}. Walls: ${r.wall.toLowerCase()}.${r.note && r.size !== null ? ' ' + r.note + '.' : ''}`;
  document.querySelectorAll('#floors [data-room]').forEach(g => { const on = g.dataset.room === r.id; g.classList.toggle('on', on); g.setAttribute('aria-pressed', on); });
}
// on small screens the picture sits above the plans, so bring it back into view
function pick(r) { show(r); if ($('rimg').getBoundingClientRect().top < 0) $('shot').scrollIntoView({ block: 'start' }); }
const step = n => { const i = ROOMS.indexOf(room); show(ROOMS[(i + n + ROOMS.length) % ROOMS.length]); };
$('prev').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1));

// ---- walkthrough, loaded only when asked for
const poster = () => { if (!started) $('stage').style.backgroundImage = `url(assets/dining-${eve ? 'evening' : 'day'}.jpg)`; };
function enter(id) {
  const hash = id ? `#${id}${eve ? '-evening' : ''}` : eve ? '#porch-evening' : '', url = 'walkthrough/index.html' + hash; let f = $('stage').querySelector('iframe');
  if (f && hash) { f.contentWindow.location.hash = hash; } else if (!f) { f = document.createElement('iframe'); f.title = 'Walkthrough of the house'; f.allow = 'fullscreen'; f.src = url; $('stage').append(f); }
  started = true; $('go').hidden = true; f.addEventListener('load', () => f.focus(), { once: true });
}
const inside = id => { enter(id); $('stage').scrollIntoView({ block: 'center' }); };
$('go').addEventListener('click', () => inside()); $('enter').addEventListener('click', () => inside(room.id));
$('start').addEventListener('click', e => { e.preventDefault(); if (started) $('stage').scrollIntoView({ block: 'center' }); else inside(); });

// ---- the five styles
function five() {
  const t = eve ? 'evening' : 'day', box = $('five'); if (!box.children.length) for (const s of Object.values(STYLES)) { const a = document.createElement('a'), i = document.createElement('img'), n = document.createElement('span'); a.href = 'styles.html#living;' + s.id; a.dataset.id = s.id; i.width = 1200; i.height = 750; i.loading = 'lazy'; i.alt = `The living room in the ${s.name} style`; n.textContent = s.name; a.append(i, n); box.append(a); }
  for (const a of box.children) a.firstChild.src = a.dataset.id === 'nordic' ? `assets/living-${t}.jpg` : `assets/styles/${a.dataset.id}-living-${t}.jpg`;
}

// ---- electrical points for the A types
const PTS = [['Power sockets', 24], ['Lights', 23], ['Ceiling fans', 7], ['Air conditioning', 5], ['Water heaters', 3], ['Data points', 2], ['Autogate', 2], ['Fibre', 1], ['TV', 1], ['Booster pump', 1], ['Doorbell', 1], ['Gate light', 1]];
for (const [n, v] of PTS) { const li = document.createElement('li'), s = document.createElement('span'), i = document.createElement('i'), b = document.createElement('b'); s.textContent = n; i.style.width = (v / 24) * 100 + '%'; b.textContent = v; li.append(s, i, b); $('points').append(li); }

// ---- the SketchUp section shows once downloads/type-a2-house.skp is in the site
fetch('downloads/type-a2-house.skp', { method: 'HEAD' }).then(r => { if (r.ok) $('model').hidden = $('modelnav').hidden = false; }).catch(() => {});

setLight(theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
