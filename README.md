# Type A2 terrace house

A website for a two-storey Type A2 terrace house: a furnished 3D walkthrough, floor plans drawn to scale with a picture of every room, and the finishes and electrical points. The whole site switches between day and evening.

![The house from the street](assets/street-day.jpg)

## Run it

The site is plain HTML, CSS and JavaScript with no build step. Browsers block its modules when the file is opened directly, so serve the folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The walkthrough loads three.js from jsDelivr and the fonts from Google, so it needs an internet connection.

## Where it is online

GitHub Pages serves the `main` branch from its root folder, at <https://siewyan.github.io/futureHome/>. Every push to `main` updates the site after a minute or two.

## What is where

| Path | What it holds |
| --- | --- |
| `index.html`, `site.js` | The home page |
| `styles.html`, `studio.js` | The Styles page: five interiors, colour pickers and matching colours |
| `base.css` | Colours, type and buttons shared by both pages |
| `walkthrough/` | The 3D walkthrough. It also runs on its own |
| `walkthrough/plan.js` | Walls, doors, rooms and the tour, in metres |
| `walkthrough/house.js` | Stairs, fittings, bedrooms and the street |
| `walkthrough/styles.js` | Colours, materials and bedding for each style |
| `walkthrough/sets.js` | Living and dining furniture for each style |
| `walkthrough/light.js`, `walkthrough/lamps.js` | The lamp control: colour temperature and CRI |
| `lighting/spectra.py` | Models the lamp spectra behind `lamps.js` |
| `walkthrough/light/` | Baked day and evening light, one pair per style |
| `music.js`, `music/` | The music button, the two recordings and the script that made them |
| `assets/` | Room pictures and the furniture outlines for the plans |
| `bake.sh`, `bake/` | Tools that bake the light |
| `downloads/` | Place for the SketchUp file |

Links carry the room, time of day, style and colours, in any order: `walkthrough/#kitchen;evening;loft;k=3500;cri=90;wall=8b8460`. Room names are the `id` values in `plan.js`. Style and colour names are in `styles.js`.

## Change the house

Change colours freely in `styles.js`. Moving, adding or removing a piece in `house.js` or `sets.js` needs a new light bake for each style it appears in. Until then that style falls back to flat light.

```sh
npm install
sudo apt-get install libembree-dev
pip install pyoidn numpy pillow
bash bake.sh loft
```

Run it once per style: `nordic`, `loft`, `japandi`, `straits` or `industrial`. Each bake takes several minutes. The pictures in `assets/` are screenshots of the walkthrough, so they need retaking after a visible change.

## Lamp light

The Light button sets the lamps' colour temperature (2200 to 6500 K) and CRI (Ra 70 to 98). `lighting/spectra.py` models a phosphor LED at each colour temperature with exactly the white of a black body, or of daylight from 5000 K. It then blends the two until the CIE Ra reaches the chosen value. Each spectrum becomes a 3 × 3 matrix that shifts surface colours, so low CRI dulls deep reds first. R9 is computed the same way.

Two simplifications matter. Surfaces are only known as sRGB, so their reflectance curves are the smoothest ones that fit. And because eyes adapt to a lamp's colour, only about 40% of the shift in white is shown. Use it to compare lamps, then check a real sample.

## Your own photos

The framed pictures are drawings in `walkthrough/textures.js` (`photo0` to `photo4`).

## Music

The music is off until a visitor presses the button. `music/day.mp3` is a medium swing and `music/evening.mp3` is a ballad on the same opening phrase. Both are original to this project. `music/compose.py` holds the scores and records them with the [FluidR3 GM soundfont](https://packages.debian.org/stable/fluid-soundfont-gm) by Frank Wen, which is under the MIT licence.

To use other recordings, replace the two files and keep their names. Check first that their licence allows use on a public website.

## Accuracy

Walls, doors, windows and stairs are scaled from a brochure floor plan using its 6,100 and 13,440 mm dimensions. Ceiling heights, window heights, the facade, the split of the lot between front and back, and the furniture styles are assumed. Check sizes on site before ordering anything built in.

This is an independent model. It is not made, approved or endorsed by the developer.
