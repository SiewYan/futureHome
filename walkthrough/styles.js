// styles.js: the five interiors. Each has its own colours, materials, bedding and furniture set.
// Colours are named by what they are for, so one name can be repainted everywhere at once.

const nordic = {
  id: 'nordic', name: 'Soft Nordic', set: 'nordic',
  line: 'Oak, linen and sage green. This is the version the walkthrough opens with.',
  pal: { fridge: '#c8cbc9', fridgeside: '#a9acab', wall: '#f1ece1', wallup: '#f1ece1', ceil: '#f1ece1', trim: '#f3efe6', floor: '#e2dacd', floorup: '#d0af8a', stair: '#c0966a', wood: '#cba680', woodlight: '#dcc09d', wooddark: '#866149', brass: '#c4a672', feature: '#cba680',
    cabinet: '#8d9c84', cabtop: '#dcc09d', splash: '#e4ddcd', counter: '#efeae0', sofa: '#d9ccb6', sofa2: '#7f9186', armchair: '#8d9c84', chair2: '#b98a6c', accent: '#b8623f', accent2: '#c9923f', sage: '#8d9c84', forest: '#3f5748', navy: '#34495f', dust: '#8aa0ad', clay: '#c98c6b',
    curtain: '#e6dccb', curtainM: '#dccdb6', curtain3: '#e3d3bd', curtain4: '#93a7b3', wall3: '#d9b79a', t4: '#e6e0d4', t4x: '#a9b5a4', tm: '#ddd4c5', tmx: '#b98f74', t2: '#dfe3dc', t2x: '#7f9384', t3: '#e6e0d4', t3x: '#8aa0ad' },
  mat: { wall: 'paint', floor: 'tileF', splash: 'tileB', cabtop: 'wood' },
  rugs: { living: 'rugA', family: 'rugC', bed4: 'rugB', master: 'rugA', bed2: 'rugC', bed3: 'rugB' },
  art: { dining: 'art0', kitchen: 'art3', bed4: 'art1', family: 'art2', stair1: 'art5', stair2: 'art4', master: 'art5', bed2: 'art4', bed3: 'art0' }, beds: {},
};

const loft = {
  id: 'loft', name: 'Sunlit loft', set: 'loft',
  line: 'Olive walls, a rust velvet sofa, walnut and orange globe lamps, after a mid-century loft on Instagram.',
  pal: { fridge: '#34403a', fridgeside: '#4a4d4b', wall: '#8b8460', wallup: '#e6dcc8', ceil: '#efe8da', trim: '#ebe1cd', floor: '#b68e68', floorup: '#b0885f', stair: '#9c7450', wood: '#99704b', woodlight: '#b3895f', wooddark: '#5f4230', brass: '#c4a05e', feature: '#8b8460',
    cabinet: '#3d4640', cabtop: '#80583a', splash: '#7d9fa3', counter: '#34322f', sofa: '#7c3a2c', sofa2: '#747254', armchair: '#24211f', chair2: '#7c3a2c', accent: '#cf6540', accent2: '#c49a4d', sage: '#8a8a55', forest: '#4e5637', navy: '#33424d', dust: '#86a0a1', clay: '#a9674a',
    curtain: '#bf9d57', curtainM: '#b98f62', curtain3: '#cfb08c', curtain4: '#86a0a1', wall3: '#b98a6f', t4: '#e9dfc9', t4x: '#7d9fa3', tm: '#e4d6bd', tmx: '#8d4c39', t2: '#e6e2d0', t2x: '#6d7050', t3: '#e9dfc9', t3x: '#b08350' },
  mat: {fridge: 'gloss',  wall: 'paint', floor: 'laminate', splash: 'zellige', cabtop: 'wood' },
  rugs: { living: 'rugK', family: 'rugK', bed4: 'rugI', master: 'rugK', bed2: 'rugC', bed3: 'rugI' },
  art: { dining: 'art6', kitchen: 'art2', bed4: 'art4', family: 'art2', stair1: 'art4', stair2: 'art6b', master: 'art6b', bed2: 'art4', bed3: 'art2' },
  beds: { bed4: { head: '#86a0a1', cover: '#efe5d1', throw: '#c49a4d' }, master: { head: '#7c3a2c', cover: '#efe4cf', slip: '#d8b184', throw: '#6f7447' }, bed2: { cover: '#6f7447', throw: '#c49a4d', fold: '#efe4cf', slip: '#c98b66' }, bed3: { head: '#c49a4d', cover: '#f0e6d3', slip: '#b98a6f', throw: '#86a0a1' } },
};

const japandi = {
  id: 'japandi', name: 'Japandi', set: 'japandi',
  line: 'Limewashed walls, pale oak, low furniture and paper lanterns, with a few near-black pieces.',
  pal: { fridge: '#e6decf', fridgeside: '#b9b3a7', wall: '#e4dac9', wallup: '#e8dfd0', ceil: '#f3eee4', trim: '#e9e0d0', floor: '#d3bfa1', floorup: '#cdb694', stair: '#c5af8d', wood: '#cbb08a', woodlight: '#d5c0a0', wooddark: '#4d3c30', brass: '#4b453e', feature: '#cbb08a',
    cabinet: '#cdbfa8', cabtop: '#cfb793', splash: '#e6ddce', counter: '#ddd4c4', sofa: '#e6ddcc', sofa2: '#b9b09d', armchair: '#4a4540', chair2: '#a59a86', accent: '#9a5f43', accent2: '#ae9671', sage: '#a2a78e', forest: '#8f927b', navy: '#3d3f42', dust: '#b7b7aa', clay: '#b98b6d',
    curtain: '#ece4d5', curtainM: '#e6dccb', curtain3: '#e3d8c6', curtain4: '#d2cbbb', wall3: '#d9cbb5', t4: '#e3dacb', t4x: '#b9ad98', tm: '#ddd2c0', tmx: '#9c8d78', t2: '#e3ddd0', t2x: '#a2a78e', t3: '#e3dacb', t3x: '#b7b0a0' },
  mat: {fridge: 'gloss',  wall: 'lime', floor: 'laminate', splash: 'zellige', cabtop: 'wood' },
  rugs: { living: 'rugJ', family: 'rugJ', bed4: 'rugJ', master: 'rugJ', bed2: 'rugJ', bed3: 'rugJ' },
  art: { dining: 'art8', kitchen: 'art1', bed4: 'art1', family: 'art8', stair1: 'art5', stair2: 'art8', master: 'art5', bed2: 'art1', bed3: 'art8' },
  beds: { bed4: { wood: '@wood', cover: '#efe8da', slip: '#d2cbbb', throw: '#a2a78e' }, master: { wood: '@wood', cover: '#f1ebdf', slip: '#ddd2bf', throw: '#8f8674', cushions: [[0, '#4a4540', 0.42]] }, bed2: { cover: '#ddd5c4', slip: '#f1ebdf', throw: '#9a5f43', cushions: [[0.1, '#bb9c68', 0.42]] }, bed3: { wood: '@woodlight', cover: '#f3ede2', slip: '#d9cbb5', throw: '#b7b7aa', cushions: [[0, '#4a4540', 0.42]] } },
  books: ['#cdbfa8', '#e6dcc8', '#8f8674', '#efe8da', '#4a4540', '#b98b6d', '#d9cbb5'],
};

const straits = {
  id: 'straits', name: 'Straits heritage', set: 'straits',
  line: 'Patterned tiles, teak and cane with jade green and peony pink, taken from Peranakan homes.',
  pal: { fridge: '#f1ede2', fridgeside: '#b9bab5', wall: '#f3ecdc', wallup: '#eef0e4', ceil: '#f7f3e9', trim: '#f4efe3', floor: '#d6c4ab', floorup: '#9a6b45', stair: '#8c5f3f', wood: '#8f6040', woodlight: '#ad8157', wooddark: '#573926', brass: '#c9a24e', feature: '#52827d',
    cabinet: '#4a786d', cabtop: '#f1ebdb', splash: '#ffffff', counter: '#f1ede3', sofa: '#f0e7d3', sofa2: '#4c7f7c', armchair: '#d3b48a', chair2: '#c0788a', accent: '#c26a7c', accent2: '#cfa055', sage: '#8fae9b', forest: '#3c6e64', navy: '#2f5666', dust: '#8db3ae', clay: '#c58a75',
    curtain: '#f4eddc', curtainM: '#efd9d3', curtain3: '#f0e2c4', curtain4: '#a9cfc7', wall3: '#e7b9b4', t4: '#f1ebdc', t4x: '#52827d', tm: '#f1e6da', tmx: '#c28a96', t2: '#eaf0e6', t2x: '#4a786d', t3: '#f1ebdc', t3x: '#cfa964' },
  mat: {fridge: 'gloss',  wall: 'paint', floor: 'tileF', splash: 'tileP', cabtop: 'lac' },
  rugs: { living: null, family: 'rugP', bed4: 'rugP', master: 'rugP', bed2: 'rugC', bed3: 'rugP' },
  art: { dining: 'art7', kitchen: 'art7b', bed4: 'art7b', family: 'art7', stair1: 'art7b', stair2: 'art1', master: 'art7b', bed2: 'art1', bed3: 'art7b' },
  beds: { bed4: { wood: '@wood', cover: '#f3ecdc', slip: '#8db3ae', throw: '#3c6e64', cushions: [[0, '#cfa055', 0.42]] }, master: { wood: '@wooddark', cover: '#f5eee0', slip: '#efc9c6', throw: '#4c7f7c', cushions: [[-0.28, '#c26a7c', 0.42], [0.32, '#cfa055', 0.4]] }, bed2: { cover: '#8fae9b', slip: '#f3ecdc', throw: '#cfa055' }, bed3: { wood: '@wood', cover: '#f7f0e2', slip: '#e7b9b4', throw: '#c26a7c', cushions: [[0, '#2f5666', 0.42]] } },
};

const industrial = {
  id: 'industrial', name: 'Brick and leather', set: 'industrial',
  line: 'Red brick, polished concrete and black steel, warmed up with tan leather and dark timber.',
  pal: { fridge: '#3a3c3d', fridgeside: '#3a3c3d', wall: '#cbc6bc', wallup: '#d6d0c5', ceil: '#dedad1', trim: '#55524d', floor: '#bdb7ad', floorup: '#8c6e54', stair: '#73583f', wood: '#8f7050', woodlight: '#80654b', wooddark: '#4f3a2b', brass: '#3a3835', feature: '#a87462',
    cabinet: '#3f4243', cabtop: '#6b5140', splash: '#e6e2da', counter: '#66635e', sofa: '#8b5a3c', sofa2: '#5d6468', armchair: '#2a2724', chair2: '#8b5a3c', accent: '#a85d3d', accent2: '#b99654', sage: '#79836f', forest: '#4b554a', navy: '#2e3a45', dust: '#7f8d92', clay: '#99705a',
    curtain: '#96938c', curtainM: '#8b8780', curtain3: '#a59c8d', curtain4: '#7f8d92', wall3: '#9d8f80', t4: '#dcd8d0', t4x: '#55585a', tm: '#d4cfc6', tmx: '#5a4b40', t2: '#d8d6cf', t2x: '#5d6468', t3: '#dcd8d0', t3x: '#8a6a50' },
  mat: { wall: 'lime', floor: 'concrete', splash: 'zellige', cabtop: 'wood' },
  rugs: { living: 'rugI', family: 'rugI', bed4: 'rugI', master: 'rugI', bed2: 'rugC', bed3: 'rugI' },
  art: { dining: 'art9', kitchen: 'art2', bed4: 'art9', family: 'art9', stair1: 'art2', stair2: 'art9', master: 'art6', bed2: 'art2', bed3: 'art9' },
  beds: { bed4: { head: '#5d6468', cover: '#e3ddd2', slip: '#7f8d92', throw: '#8b5a3c' }, master: { head: '#6b4a33', cover: '#e6e0d5', slip: '#a59c8d', throw: '#3f4243', cushions: [[-0.28, '#a85d3d', 0.42], [0.32, '#b99654', 0.4]] }, bed2: { wood: '@wooddark', cover: '#6f7a78', slip: '#d9d3c7', throw: '#8b5a3c' }, bed3: { head: '#8a7a69', cover: '#e6e0d5', slip: '#a59c8d', throw: '#4b554a' } },
};

export const STYLES = { loft, japandi, straits, industrial, nordic };

// What a visitor can repaint. `to` lists the colour names it sets, with a lightness factor for each.
export const PICKS = [
  { id: 'wall', name: 'Walls downstairs', room: 'living', to: { wall: 1 }, tips: ['#8b8460', '#f3ecdc', '#b98a6f', '#7f9384', '#b9c3c0', '#3f5a57'] },
  { id: 'wallup', name: 'Walls upstairs', room: 'master', to: { wallup: 1 }, tips: ['#f1ece1', '#e8dcc3', '#c9d0c2', '#d9b79a', '#b9c7cc', '#8b8460'] },
  { id: 'feature', name: 'TV wall', room: 'living', to: { feature: 1 }, tips: ['#cba680', '#52827d', '#a87462', '#8a5a3c', '#5a6b5c', '#e0d2bb'] },
  { id: 'floor', name: 'Floor downstairs', room: 'dining', to: { floor: 1 }, tips: ['#e2dacd', '#b68e68', '#d3bfa1', '#bdb7ad', '#8f6b4b', '#cfae9a'] },
  { id: 'wood', name: 'Timber furniture', room: 'dining', to: { wood: 1, woodlight: 1.13, wooddark: 0.66 }, tips: ['#cba680', '#99704b', '#cbb08a', '#8f6040', '#7a5539', '#4d3c30'] },
  { id: 'sofa', name: 'Sofa', room: 'living', to: { sofa: 1 }, tips: ['#7c3a2c', '#d9ccb6', '#8b5a3c', '#3f6b63', '#3b4f66', '#c79a3f'] },
  { id: 'armchair', name: 'Armchair', room: 'living', to: { armchair: 1 }, tips: ['#24211f', '#8d9c84', '#cf6540', '#4a4540', '#c49a4d', '#86a0a1'] },
  { id: 'cabinet', name: 'Kitchen cabinets', room: 'kitchen', to: { cabinet: 1 }, tips: ['#8d9c84', '#3d4640', '#4a786d', '#cdbfa8', '#2f4257', '#b5654a'] },
  { id: 'fridge', name: 'Fridge doors', room: 'kitchen', to: { fridge: 1 }, tips: ['#c8cbc9', '#34403a', '#e6decf', '#3a3c3d', '#7d9fa3', '#c58a75'] },
  { id: 'splash', name: 'Kitchen wall tiles', room: 'kitchen', to: { splash: 1 }, tips: ['#e4ddcd', '#7d9fa3', '#a9b88f', '#c58a75', '#ffffff', '#34545c'] },
  { id: 'curtain', name: 'Curtains', room: 'living', to: { curtain: 1, curtainM: 1, curtain3: 1, curtain4: 1 }, tips: ['#e6dccb', '#bf9d57', '#8b8780', '#7f9384', '#d9a08c', '#f4eddc'] },
  { id: 'accent', name: 'Lamps and cushions', room: 'dining', to: { accent: 1 }, tips: ['#cf6540', '#b8623f', '#c26a7c', '#cfa055', '#2f5666', '#5a6b3f'] },
];

const part = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), two = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const shade = (hex, k) => (k === 1 ? hex : '#' + [0, 1, 2].map(i => two(k > 1 ? part(hex, i) + (255 - part(hex, i)) * (k - 1) * 1.6 : part(hex, i) * k)).join(''));
// picks { wall: '#hex' } -> colour names { wall: '#hex', ... }
export function paints(picks) { const out = {}; for (const p of PICKS) if (picks[p.id]) for (const [k, f] of Object.entries(p.to)) out[k] = shade(picks[p.id], f); return out; }

// Links look like #living;evening;loft;wall=8d8455;sofa=a2402a
export function readLink(hash) {
  const out = { room: null, eve: false, style: null, bare: false, lamp: null, picks: {} };
  for (const s of decodeURIComponent(hash.replace(/^#/, '')).split(';').filter(Boolean)) {
    const [k, v] = s.split('='); if ((k === 'k' || k === 'cri') && +v) out.lamp = { ...out.lamp, [k]: k === 'k' ? Math.max(2200, Math.min(6500, +v)) : Math.max(70, Math.min(98, +v)) }; else if (v) { if (PICKS.some(p => p.id === k) && /^[0-9a-f]{6}$/i.test(v)) out.picks[k] = '#' + v.toLowerCase(); } else if (STYLES[k]) out.style = k; else if (k === 'evening') out.eve = true; else if (k === 'bare') out.bare = true; else { const [r, t] = k.split('-'); out.room = r; if (t === 'evening') out.eve = true; }
  }
  return out;
}
export const writeLink = ({ room, eve, style, picks, lamp }) => '#' + [room, eve ? 'evening' : '', style, ...(lamp && (lamp.k !== 3000 || lamp.cri !== 95) ? ['k=' + lamp.k, 'cri=' + lamp.cri] : []), ...Object.entries(picks || {}).map(([k, v]) => k + '=' + v.slice(1))].filter(Boolean).join(';');
