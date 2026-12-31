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
| `index.html`, `site.js` | The website |
| `walkthrough/` | The 3D walkthrough. It also runs on its own |
| `walkthrough/plan.js` | Walls, doors, rooms and the tour, in metres |
| `walkthrough/house.js` | Stairs, fittings, furniture and the street |
| `walkthrough/light-*.jpg` | Baked day and evening light |
| `music.js`, `music/` | The music button, the two recordings and the script that made them |
| `assets/` | Room pictures and the furniture outlines for the plans |
| `bake.sh`, `bake/` | Tools that bake the light |
| `downloads/` | Place for the SketchUp file |

Link straight to a room with `walkthrough/#kitchen`, or `walkthrough/#kitchen-evening` after dark. Room names are the `id` values in `plan.js`.

## Change the house

Colours can be changed freely in `house.js`. Moving, adding or removing a piece needs a new light bake. Until then the walkthrough falls back to flat light.

```sh
npm install
sudo apt-get install libembree-dev
pip install pyoidn numpy pillow
bash bake.sh
```

A full bake takes a few minutes. The pictures in `assets/` are screenshots of the walkthrough, so they need retaking after a visible change.

## Music

The music is off until a visitor presses the button. `music/day.mp3` is a medium swing and `music/evening.mp3` is a ballad on the same opening phrase. Both are original to this project. `music/compose.py` holds the scores and records them with the [FluidR3 GM soundfont](https://packages.debian.org/stable/fluid-soundfont-gm) by Frank Wen, which is under the MIT licence.

To use other recordings, replace the two files and keep their names. Check first that their licence allows use on a public website.

## Accuracy

Walls, doors, windows and stairs are scaled from a brochure floor plan using its 6,100 and 13,440 mm dimensions. Ceiling heights, window heights, the facade, the split of the lot between front and back, and the furniture styles are assumed. Check sizes on site before ordering anything built in.

This is an independent model. It is not made, approved or endorsed by the developer.
