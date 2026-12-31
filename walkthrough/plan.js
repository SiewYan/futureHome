// plan.js: the A2 brochure plan in metres, measured off the drawing using its 6100 and 13440 mm dimensions.
// x runs left to right across the 20 ft frontage, z runs from the rear wall (0) to the front wall (13.44), y is up.
export const W = 6.1, DEPTH = 13.44, H1 = 3.3, CEIL0 = 3.05, CEIL1 = 6.25, RISE = H1 / 19;
export const XL = 0.078, XR = 6.024, FRONT = 19.54, REAR = -1.8;

// Walls: x0, x1, z0, z1, openings along the long side as [from, to, sill, head], and an optional height.
export const WALLS = [
  // ground floor
  { f: 0, r: [-0.075, XL, 0.568, 13.44] },
  { f: 0, r: [XR, 6.175, 2.551, 13.44] },
  { f: 0, r: [2.07, 4.774, 0, 0.151] },
  { f: 0, r: [2.07, 2.216, 0.151, 2.551], o: [[1.647, 2.43, 0, 2.1]] },
  { f: 0, r: [4.622, 4.774, 0.151, 2.551], o: [[0.743, 1.358, 1.35, 2.25]] },
  { f: 0, r: [2.07, XR, 2.551, 2.702], o: [[3.5, 4.44, 0, 2.1], [4.87, 5.97, 0.9, 2.25]] },
  { f: 0, r: [XL, 2.07, 1.453, 1.604], o: [[0.13, 0.975, 1.05, 2.25], [1.094, 1.946, 0, 2.1]] },
  { f: 0, r: [2.974, 3.126, 2.702, 5.996], o: [[4.955, 5.845, 0, 2.1]] },
  { f: 0, r: [2.974, XR, 5.996, 6.147] },
  { f: 0, r: [4.073, XR, 11.41, 11.56] },
  { f: 0, r: [XL, XR, 13.29, 13.44], o: [[1.07, 3.334, 0, 2.4], [4.267, 5.26, 0, 2.3]] },
  // first floor
  { f: 1, r: [-0.075, XL, 1.453, 13.44] },
  { f: 1, r: [XR, 6.175, 2.551, 13.44] },
  { f: 1, r: [1.326, 4.779, 0, 0.151], o: [[1.79, 2.38, 1.35, 2.25], [3.737, 4.324, 1.35, 2.25]] },
  { f: 1, r: [1.326, 1.482, 0.151, 2.551] },
  { f: 1, r: [2.979, 3.126, 0.151, 5.991] },
  { f: 1, r: [4.627, 4.779, 0.151, 2.551] },
  { f: 1, r: [1.326, 2.979, 2.551, 2.702], o: [[1.6, 2.36, 0, 2.1]] },
  { f: 1, r: [3.126, XR, 2.551, 2.702], o: [[3.746, 4.51, 0, 2.1], [4.85, 5.97, 0.9, 2.25]] },
  { f: 1, r: [XL, 1.326, 1.453, 1.604], o: [[0.13, 1.27, 0.95, 2.25]] },
  { f: 1, r: [XL, XR, 5.991, 6.148], o: [[2.05, 2.9, 0, 2.1], [3.197, 4.05, 0, 2.1]] },
  { f: 1, r: [XL, 4.078, 8.552, 8.703], o: [[3.14, 3.993, 0, 2.1]] },
  { f: 1, r: [4.078, 4.229, 8.552, 13.29], o: [[12.42, 13.165, 0, 2.1]] },
  { f: 1, r: [4.078, 4.229, 7.094, 8.552], h: 1.05 },
  { f: 1, r: [4.229, 4.93, 7.094, 7.25], h: 1.05, drop: 0.36 },
  { f: 1, r: [4.229, XR, 10.435, 10.586] },
  { f: 1, r: [XL, XR, 13.29, 13.44], o: [[1.08, 3.34, 0.55, 2.35], [4.987, 5.7, 1.35, 2.25]] },
];

// Doors: hinge point, closed direction, open direction, width, height.
export const DOORS = [
  { id: 'main', f: 0, at: [5.25, 13.33], c: [-1, 0], o: [0, -1], w: 0.975, h: 2.28, main: true },
  { id: 'yard', f: 0, at: [1.935, 1.49], c: [-1, 0], o: [0, -1], w: 0.83, h: 2.08 },
  { id: 'bath4a', f: 0, at: [2.18, 2.418], c: [0, -1], o: [1, 0], w: 0.76, h: 2.08 },
  { id: 'bath4b', f: 0, at: [4.428, 2.588], c: [-1, 0], o: [0, -1], w: 0.916, h: 2.08 },
  { id: 'bed4', f: 0, at: [3.09, 5.833], c: [0, -1], o: [1, 0], w: 0.866, h: 2.08 },
  { id: 'bath2', f: 1, at: [1.612, 2.588], c: [1, 0], o: [0, -1], w: 0.736, h: 2.08 },
  { id: 'bath3', f: 1, at: [4.498, 2.588], c: [-1, 0], o: [0, -1], w: 0.74, h: 2.08 },
  { id: 'bed2', f: 1, at: [2.888, 6.03], c: [-1, 0], o: [0, -1], w: 0.826, h: 2.08 },
  { id: 'bed3', f: 1, at: [3.209, 6.03], c: [1, 0], o: [0, -1], w: 0.829, h: 2.08 },
  { id: 'master', f: 1, at: [3.981, 8.666], c: [-1, 0], o: [0, 1], w: 0.829, h: 2.08 },
  { id: 'mbath', f: 1, at: [4.19, 13.153], c: [0, -1], o: [1, 0], w: 0.721, h: 2.08 },
];

// Rooms: footprint for the map, size shown, finishes from the specification sheet, and a good standing point (x, z, yaw, pitch).
export const ROOMS = [
  { id: 'porch', name: 'Car porch', f: 0, r: [XL, 13.44, XR, FRONT], size: null, floor: 'Concrete imprint', wall: 'Plaster and paint', v: [4.75, 18.3, 0.12, 0.02], out: 1 },
  { id: 'living', name: 'Living', f: 0, r: [XL, 9.0, 4.41, 13.29], floor: 'Tiles', wall: 'Plaster, skim coat and paint', v: [3.95, 12.95, 0.72, -0.1], open: 1 },
  { id: 'entry', name: 'Entrance', f: 0, r: [4.073, 11.56, XR, 13.29], floor: 'Tiles', wall: 'Plaster, skim coat and paint', v: [4.3, 11.85, -2.2, -0.08] },
  { id: 'dining', name: 'Dining', f: 0, r: [XL, 6.176, 4.41, 9.0], floor: 'Tiles', wall: 'Plaster, skim coat and paint', v: [4.2, 8.85, 1.12, -0.1], open: 1 },
  { id: 'stair', name: 'Staircase', f: 0, r: [4.41, 6.147, XR, 11.41], size: null, floor: 'Laminated flooring', wall: 'Plaster, skim coat and paint', v: [5.45, 10.95, 0.12, 0.12], note: '19 risers, two quarter landings' },
  { id: 'kitchen', name: 'Kitchen', f: 0, r: [XL, 1.604, 2.974, 6.176], floor: 'Tiles', wall: 'Tiles, plaster, skim coat and paint', v: [1.12, 5.85, -0.3, -0.1] },
  { id: 'yard', name: 'Yard', f: 0, r: [XL, 0.573, 2.07, 1.453], floor: 'Tiles', wall: 'Plaster and paint', v: [1.75, -1.1, 2.75, -0.1], out: 1 },
  { id: 'bath4', name: 'Bath 4', f: 0, r: [2.216, 0.151, 4.622, 2.551], floor: 'Tiles', wall: 'Tiles up to ceiling height', v: [2.62, 2.3, -0.8, -0.2], note: 'Two doors, kitchen and bedroom 4' },
  { id: 'bed4', name: 'Bedroom 4', f: 0, r: [3.126, 2.702, XR, 5.996], floor: 'Tiles', wall: 'Plaster, skim coat and paint', v: [3.45, 5.35, -0.75, -0.15] },
  { id: 'family', name: 'Family area', f: 1, r: [XL, 6.148, 4.078, 8.552], floor: 'Laminated flooring', wall: 'Plaster, skim coat and paint', v: [3.75, 6.55, 2.1, -0.15] },
  { id: 'master', name: 'Master bedroom', f: 1, r: [XL, 8.703, 4.078, 13.29], floor: 'Laminated flooring', wall: 'Plaster, skim coat and paint', v: [3.6, 9.35, 2.55, -0.12] },
  { id: 'mbath', name: 'Master bath', f: 1, r: [4.229, 10.586, 5.73, 13.29], floor: 'Tiles', wall: 'Tiles up to ceiling height', v: [4.46, 13.05, -0.5, -0.24] },
  { id: 'bed2', name: 'Bedroom 2', f: 1, r: [XL, 2.702, 2.979, 5.991], more: [XL, 1.604, 1.326, 2.702], floor: 'Laminated flooring', wall: 'Plaster, skim coat and paint', v: [2.55, 5.2, 0.62, -0.14], note: 'Plus a study nook, 1.2 × 1.1 m' },
  { id: 'bath2', name: 'Bath 2', f: 1, r: [1.482, 0.151, 2.827, 2.551], floor: 'Tiles', wall: 'Tiles up to ceiling height', v: [1.66, 2.33, -0.42, -0.26] },
  { id: 'bed3', name: 'Bedroom 3', f: 1, r: [3.126, 2.702, XR, 5.991], floor: 'Laminated flooring', wall: 'Plaster, skim coat and paint', v: [3.5, 5.2, -0.62, -0.14] },
  { id: 'bath3', name: 'Bath 3', f: 1, r: [3.282, 0.151, 4.627, 2.551], floor: 'Tiles', wall: 'Tiles up to ceiling height', v: [4.45, 2.32, 0.42, -0.26] },
];

// Guided walk: [x, z] steps; a string names the room to pause in.
export const TOUR = [
  [4.75, 17.6], [4.75, 14.2], [4.75, 12.6], 'entry', [3.75, 12.6], [3.7, 11.9], 'living', [3.7, 9.6], 'dining', [3.6, 7.2], [2.0, 6.6], [1.6, 5.4], 'kitchen',
  [1.55, 2.4], [1.52, 0.9], [1.5, 0.3], 'yard', [1.52, 0.9], [1.55, 2.05], [2.6, 2.05], 'bath4', [3.95, 2.1], [3.95, 3.1], 'bed4', [3.6, 4.2], [3.6, 5.4], [2.7, 5.4], [2.6, 6.6], [3.7, 7.4],
  [3.75, 10.86], [5.45, 10.86], [5.45, 6.7], [4.3, 6.62], [3.7, 6.7], 'family', [3.6, 7.6], [3.57, 9.2], 'master', [3.2, 11.0], [3.3, 12.79], [4.6, 12.79], 'mbath', [3.3, 12.79], [3.2, 11.0], [3.57, 9.2], [3.57, 7.4],
  [3.62, 6.6], [3.62, 5.2], 'bed3', [3.8, 3.4], [4.12, 3.06], [4.1, 2.1], 'bath3', [4.12, 3.06], [3.8, 3.4], [3.62, 5.2], [3.6, 6.6], [2.47, 6.6], [2.47, 5.2], 'bed2', [2.35, 3.3], [1.98, 3.1], [1.98, 2.0], 'bath2',
];
