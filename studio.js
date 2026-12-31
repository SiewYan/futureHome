// studio.js: the Styles page. Picks a style, repaints surfaces and suggests colours that go together.
import { STYLES, PICKS, readLink, writeLink } from './walkthrough/styles.js';
import { musicLight } from './music.js';
import { LAMP, controls } from './walkthrough/light.js';

const $ = id => document.getElementById(id), make = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const ROOMS = [['living', 'Living'], ['dining', 'Dining'], ['kitchen', 'Kitchen'], ['family', 'Family area'], ['master', 'Master bedroom'], ['bed2', 'Bedroom 2'], ['bed3', 'Bedroom 3'], ['bed4', 'Bedroom 4']];
const KEEP = 'type-a2-look'; let kept = null; try { kept = JSON.parse(localStorage.getItem(KEEP)); } catch {}
const link = readLink(location.hash), theme = document.documentElement.dataset.theme;
const S = { room: ROOMS.some(r => r[0] === link.room) ? link.room : 'living', style: link.style || (STYLES[kept?.style] ? kept.style : 'loft'), picks: link.style ? link.picks : kept?.picks || {}, lamp: { ...LAMP, ...(link.style ? link.lamp : kept?.lamp) }, eve: link.eve || (theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches), last: null, open: null };

const picture = (id, room, eve = S.eve) => (id === 'nordic' ? `assets/${room}-${eve ? 'evening' : 'day'}.jpg` : `assets/styles/${id}-${room}-${eve ? 'evening' : 'day'}.jpg`);
const colour = p => S.picks[p.id] || STYLES[S.style].pal[Object.keys(p.to)[0]];

// ---- the 3D view
const frame = make('iframe', { title: '3D view of the house in the chosen style', allow: 'fullscreen' });
const tell = m => frame.contentWindow?.postMessage(m, '*'); let ready = false, soon = 0;
$('stage').style.backgroundImage = `url(${picture(S.style, 'living')})`; frame.src = 'walkthrough/index.html' + writeLink({ ...S, style: S.style + ';bare' }); $('stage').append(frame);
addEventListener('message', e => {
  if (e.source !== frame.contentWindow || !e.data) return;
  if (e.data.ready) { ready = true; tell({ look: S.style, picks: S.picks, eve: S.eve, lamp: S.lamp }); } else if (e.data.at) { if (S.room !== e.data.at) { S.room = e.data.at; draw(); } } else if (typeof e.data.eve === 'boolean') { S.eve = e.data.eve; light(); } else if (e.data.failed) { S.style = e.data.look; draw(); }
});
function send(room) { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => { if (ready) tell({ look: S.style, picks: S.picks, ...(room ? { room } : {}) }); }); }

// ---- changes
function save() {
  const h = writeLink(S); try { history.replaceState(null, '', h); } catch {} $('open').href = 'walkthrough/index.html' + h; try { localStorage.setItem(KEEP, JSON.stringify({ style: S.style, picks: S.picks, lamp: S.lamp })); } catch {}
}
function choose(id) { if (id === S.style && !Object.keys(S.picks).length) return; S.style = id; S.picks = {}; S.last = null; send(); draw(); }
function paint(id, hex) { S.picks = { ...S.picks, [id]: hex.toLowerCase() }; S.last = id; send(); draw(); }
function look(room) { S.room = room; if (ready) tell({ room }); draw(); }

const lamps = controls($('lampbox'), S.lamp, v => { S.lamp = v; save(); if (ready) tell({ lamp: v }); }, () => { S.eve = true; if (ready) tell({ eve: true }); light(); });

// ---- colour matching, worked out in OKLCH so that equal steps look equal
const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
function toLCH(hex) {
  const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255)), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function toHex(L, C, H) {
  for (let c = C; ; c -= 0.004) {
    const a = c * Math.cos((H * Math.PI) / 180), b = c * Math.sin((H * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; if (c <= 0 || rgb.every(v => v >= -0.0005 && v <= 1.0005)) return '#' + rgb.map(v => Math.round(gam(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
// each recipe: surface -> [lightness, chroma, hue steps away from the chosen colour]
const RECIPES = [
  ['Close shades', { wall: [0.88, 0.025, 0], wallup: [0.91, 0.018, 0], feature: [0.62, 0.05, -8], sofa: [0.56, 0.055, 12], armchair: [0.4, 0.035, -14], cabinet: [0.5, 0.045, -10], splash: [0.84, 0.03, 10], curtain: [0.82, 0.035, 16], accent: [0.62, 0.1, 26] }],
  ['Opposite colours', { wall: [0.88, 0.022, 180], wallup: [0.91, 0.02, 0], feature: [0.55, 0.055, 0], sofa: [0.43, 0.095, 180], armchair: [0.32, 0.02, 0], cabinet: [0.4, 0.04, 14], splash: [0.76, 0.045, 192], curtain: [0.76, 0.05, 172], accent: [0.62, 0.125, 6] }],
  ['Three-way mix', { wall: [0.88, 0.024, 120], wallup: [0.91, 0.02, -120], feature: [0.58, 0.06, 0], sofa: [0.47, 0.075, 120], armchair: [0.34, 0.03, -120], cabinet: [0.46, 0.05, 0], splash: [0.8, 0.045, -120], curtain: [0.8, 0.045, -112], accent: [0.64, 0.125, 18] }],
];
function matches() {
  const base = PICKS.find(p => p.id === S.last) || PICKS[0], hex = colour(base), [, c, h] = toLCH(hex), hue = c < 0.018 ? 75 : h;
  return { base, hex, sets: RECIPES.map(([name, R]) => ({ name, picks: Object.fromEntries(Object.entries(R).map(([k, [l, ch, d]]) => [k, k === base.id ? hex : toHex(l, ch, hue + d)])) })) };
}

// ---- the panel
for (const s of Object.values(STYLES)) {
  const dots = make('span', { className: 'dots' }, ...['wall', 'sofa', 'wood', 'cabinet', 'accent'].map(k => { const i = make('i'); i.style.background = s.pal[k]; return i; })); dots.setAttribute('aria-hidden', 'true');
  const b = make('button', { onclick: () => choose(s.id) }, make('img', { alt: '', width: 1200, height: 750 }), make('span', {}, s.name, dots)); b.dataset.id = s.id; $('list').append(b);
}
for (const [id, name] of ROOMS) { const b = make('button', { textContent: name, onclick: () => look(id) }); b.dataset.id = id; $('rooms').append(b); }
for (const p of PICKS) {
  const own = make('input', { type: 'color', oninput: e => paint(p.id, e.target.value) }), box = make('div', { className: 'pick' }), undo = make('button', { className: 'text', textContent: 'Undo', onclick: () => { const { [p.id]: _, ...rest } = S.picks; S.picks = rest; send(); draw(); } });
  const head = make('button', { onclick: () => { S.open = S.open === p.id ? null : p.id; if (S.open) { S.last = p.id; if (S.room !== p.room) look(p.room); } draw(); } }, make('i'), p.name), row = make('div', { className: 'row' }, head, box); row.dataset.id = p.id;
  for (const t of p.tips) { const c = make('button', { className: 'c', onclick: () => paint(p.id, t) }); c.style.background = t; c.dataset.c = t; box.append(c); } box.append(make('label', {}, own, 'Your own'), undo); $('rows').append(row);
}
const NAMES = { '#f1ece1': 'warm white' };
function draw() {
  save(); lamps.room(S.room); const st = STYLES[S.style]; $('line').textContent = st.line;
  for (const b of $('list').children) b.setAttribute('aria-pressed', b.dataset.id === S.style);
  for (const b of $('rooms').children) b.setAttribute('aria-pressed', b.dataset.id === S.room);
  for (const r of $('rows').children) {
    const p = PICKS.find(q => q.id === r.dataset.id), c = colour(p), open = S.open === p.id; r.classList.toggle('open', open); r.firstChild.setAttribute('aria-expanded', open); r.firstChild.firstChild.style.background = c; r.querySelector('input').value = c; r.querySelector('.text').hidden = !S.picks[p.id];
    [...r.querySelectorAll('.c')].forEach((b, i) => { b.setAttribute('aria-pressed', b.dataset.c === c); b.setAttribute('aria-label', `${p.name}, colour ${i + 1}, ${NAMES[b.dataset.c] || b.dataset.c}`); });
  }
  const m = matches(); $('mtext').textContent = `Each set is built around the colour of the ${m.base.id === 'feature' ? 'TV wall' : m.base.name.toLowerCase()}. Open another surface to start from that one.`;
  $('match').replaceChildren(...m.sets.map(s => { const strip = make('span', {}, ...['wall', 'sofa', 'cabinet', 'curtain', 'accent'].map(k => { const i = make('i'); i.style.background = s.picks[k]; return i; })); return make('button', { onclick: () => { S.picks = { ...S.picks, ...s.picks }; S.last = m.base.id; send(); draw(); } }, s.name, strip); }));
  $('reset').hidden = !Object.keys(S.picks).length;
}
$('reset').addEventListener('click', () => { S.picks = {}; send(); draw(); });
$('copy').addEventListener('click', async () => { save(); let ok = false; try { await navigator.clipboard.writeText(location.href.split('#')[0] + writeLink(S)); ok = true; } catch {} $('said').textContent = ok ? 'Link copied. It opens this style with these colours.' : 'The browser blocked copying. Copy the address from the address bar instead.'; });

// ---- where the ideas came from
const FROM = {
  loft: ['dining', 'Olive walls, a rust velvet corner sofa, a kilim rug, record ledges, a buttoned black chair and orange globe lamps. The beams and the warm timber floor come from the same reel.', [['Step inside our home', 'https://www.instagram.com/reel/DhAuNJNokak/', 'Instagram reel by eloisepreen, a mid-century loft'], ['Five olive green living rooms', 'https://livingetc.com/ideas/olive-green-living-rooms', 'Livingetc, including which sofa colours suit olive walls'], ['Mid-century eclectic living room with olive walls', 'https://www.spacejoy.com/interior-designs/living-room-ideas/mid-century-eclectic-living-room-with-olive-green-walls-645d69b2f8a05b0018118298', 'Spacejoy, with an oxblood patterned rug']]],
  japandi: ['living', 'Oak panels, limewashed walls and low furniture. The paper lanterns and near-black pieces stop it from looking flat.', [['A two-storey terrace in Shah Alam', 'https://thestar.com.my/lifestyle/living/2024/01/25/malaysian-japandi-inspired-2-storey-home-filled-with-multi-functional-furniture', 'The Star, a new terrace house by FRAL Design Studio'], ['Serene Japandi homes in Malaysia', 'https://www.tatlerasia.com/homes/home-tours/serene-japandi-homes-malaysia', 'Tatler Asia, a round-up with oak veneer and pale walls'], ['A terrace house in Tanah Merah', 'https://www.homeanddecor.com.sg/gallery/house-tour-350k-reno-turns-this-terrace-home-in-tanah-merah-into-a-cosy-pad-with-a-japandi-theme/', 'Home & Decor Singapore, by EightyTwo']]],
  straits: ['kitchen', 'Flower tiles on the floor and kitchen wall, cane and teak seating, and jade cabinets. Pink and ochre are kept to small pieces.', [['A modern take on Peranakan heritage', 'https://www.tatlerasia.com/homes/home-tours/r-plus-studio-reimagined-peranakan-heritage-in-singapore-apartment', 'Tatler Asia, with rattan and a patterned tile entrance'], ['A shophouse-style terrace in Siglap', 'https://citynomads.com/designs-on-asia-peranakan-inspired-terrace-house-in-siglap-singapore-amp-design-co/', 'City Nomads, an inter-terrace house'], ['Best heritage and culture home', 'https://www.homeanddecor.com.sg/interior-design/top-class-2027-naim-design-studio-best-heritage-culture', 'Home & Decor Singapore, with teak, terrazzo and Peranakan tiles']]],
  industrial: ['living', 'One brick wall, a concrete floor, black steel and tan leather. Timber and plants keep it from feeling cold.', [['NJ House, Putra Heights', 'https://archello.com/project/nj-house', 'Archello, an intermediate linked house with a red brick wall'], ['Five industrial-chic homes in Malaysia', 'https://www.tatlerasia.com/homes/home-tours/5-edgy-industrial-chic-homes-in-malaysia', 'Tatler Asia, including a Bangsar terrace house'], ['Double Vision, Bangsar', 'https://habitusliving.com/projects/double-vision', 'Habitus Living, a two-storey terrace in concrete, brick and timber']]],
};
for (const [id, [room, text, links]] of Object.entries(FROM)) {
  const img = make('img', { alt: `The ${room} room in the ${STYLES[id].name} style`.replace('kitchen room', 'kitchen'), width: 1200, height: 750, loading: 'lazy' }); img.dataset.id = id; img.dataset.room = room;
  $('sources').append(make('article', { className: 'one' }, img, make('div', {}, make('h3', { textContent: STYLES[id].name }), make('p', { textContent: text }), make('ul', {}, ...links.map(([t, u, n]) => make('li', {}, make('a', { href: u, target: '_blank', rel: 'noopener', textContent: t }), make('span', { textContent: n })))), make('button', { className: 'text', textContent: 'Try this style', onclick: () => { choose(id); $('studio').scrollIntoView(); } }))));
}
function light() {
  document.body.classList.toggle('evening', S.eve); musicLight(S.eve); lamps.day(!S.eve); save();
  for (const b of $('list').children) b.querySelector('img').src = picture(b.dataset.id, 'living'); for (const i of $('sources').querySelectorAll('img')) i.src = picture(i.dataset.id, i.dataset.room);
}
light(); draw();
