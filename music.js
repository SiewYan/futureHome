// music.js: background jazz, off until a visitor asks for it. One piece for day, another for evening.
const TRACK = { day: 'music/day.mp3', evening: 'music/evening.mp3' }, LEVEL = 0.45;
const buttons = [...document.querySelectorAll('[data-music]')];
let on = false, eve = false, failed = false, a = null, canFade = true, turn = 0;

function draw() {
  for (const b of buttons) {
    const text = failed ? 'Music unavailable' : on ? 'Pause music' : 'Play music', t = b.querySelector('.t'); b.classList.toggle('on', on); b.disabled = failed;
    if (t) t.textContent = text; else b.setAttribute('aria-label', text);
  }
}
// iPhones keep volume on the hardware buttons, so there the music simply starts and stops
const fade = (to, ms) => new Promise(done => {
  if (!canFade || ms <= 0) { if (canFade) a.volume = to; return done(); }
  const mine = turn, from = a.volume, t0 = performance.now(), id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); if (mine !== turn) { clearInterval(id); return done(); } a.volume = from + (to - from) * k; if (k === 1) { clearInterval(id); done(); } }, 40);
});
async function sync() { // brings the player in line with what was asked for, whatever it was doing
  const mine = ++turn, src = TRACK[eve ? 'evening' : 'day'];
  if (!a) { if (!on) return; a = new Audio(); a.loop = true; a.preload = 'auto'; a.volume = 0; canFade = a.volume === 0; }
  const change = a.dataset.src !== src;
  if (!a.paused && (!on || change)) { await fade(0, on ? 900 : 350); if (mine !== turn) return; a.pause(); }
  if (!on || document.hidden) return;
  if (change) { a.src = src; a.dataset.src = src; }
  try { await a.play(); } catch (e) { if (mine === turn && e.name !== 'AbortError') { on = false; failed = e.name === 'NotSupportedError'; draw(); } return; }
  if (mine === turn) fade(LEVEL, 1400);
}
for (const b of buttons) b.addEventListener('click', () => { on = !on; draw(); sync(); });
document.addEventListener('visibilitychange', () => { if (a && on) { if (document.hidden) { turn++; a.pause(); } else sync(); } });
export function musicLight(v) { if (v === eve) return; eve = v; if (on) sync(); }

// the round button takes over once the one in the opening picture has scrolled away
const round = document.getElementById('tune'), dock = document.getElementById('dock'); if (dock) new IntersectionObserver(([e]) => { round.hidden = e.isIntersecting; }).observe(dock); else round.hidden = false;
draw();
