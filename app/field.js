// The field: plays the animal's frames in large pixels, with the same animal at its actual size next to it. The ground moves at the real speed of the animation, so you can see whether the paws slide.
import { TILE, lay } from './ground.js';
import { createStamp, edges, inksOf } from './stamp.js';

/** The place of each direction when there are several on the field: empty frame margins are gone, columns and rows follow the largest one. */
function arrange({ w, h, views, across }) {
  if (views.length === 1) return { w, h, spots: [[0, 0]] };
  const boxes = views.map((frames) => edges(frames, w));
  const gap = 5, rows = Math.ceil(views.length / across), wide = Array.from({ length: across }, (_, c) => Math.max(...boxes.filter((_, i) => i % across === c).map((b) => b.r - b.l)) + gap), tall = Array.from({ length: rows }, (_, k) => { const list = boxes.slice(k * across, (k + 1) * across), t = Math.min(...list.map((b) => b.t)); return { t, h: Math.max(...list.map((b) => b.b)) - t + gap }; });
  const sum = (list) => list.reduce((a, n) => a + n, 0);
  return { w: sum(wide), h: sum(tall.map((r) => r.h)), spots: boxes.map((b, i) => { const c = i % across, k = Math.floor(i / across); return [sum(wide.slice(0, c)) + Math.round((wide[c] - (b.r - b.l)) / 2) - b.l, sum(tall.slice(0, k).map((r) => r.h)) + Math.round(gap / 2) - tall[k].t]; }) };
}
/** A canvas over the whole parent with pixels of z monitor pixels. Returns the middle of the free part in canvas pixels. */
export function stretch(canvas, z, f) {
  const dpr = window.devicePixelRatio || 1, cw = Math.ceil(canvas.parentElement.clientWidth * dpr / z), ch = Math.ceil(canvas.parentElement.clientHeight * dpr / z);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  canvas.style.setProperty('--w', `${cw * z / dpr}px`); canvas.style.setProperty('--h', `${ch * z / dpr}px`);
  return { x: (f.x + f.w / 2) * dpr / z, y: (f.y + f.h / 2) * dpr / z };
}

const TIGHT = .4;                          // how much of the field the animal may cover at its actual size; more than that hides the field, and a large animal looks almost the same anyway
export function createField(canvas, real, { free, zoom, onframe }) {
  const g = canvas.getContext('2d'), small = real.getContext('2d'), stamp = createStamp();
  let shown = null, live = null, plan = null, land = null, inks = null, k = 0, wait = 0, last = 0, playing = true, awake = true, gone = [0, 0], dirty = true, stood = 0, glide = 0;

  /** Where to draw and how many times larger. The scale and the ground line follow shown.room, shared by all cameras: the camera changes, and the animal keeps its size and place.
      The largest is when it still fits the free space. It starts smaller, to leave air around the animal: on a big monitor it would fill the screen. Eight directions are small already, so they get all the room. */
  function measure() {
    const dpr = window.devicePixelRatio || 1, f = free(), { w, h } = plan, one = shown.views.length === 1, box = one ? shown.room : plan, fits = (b) => Math.min(14 * dpr, f.w * dpr / b.w, f.h * dpr / b.h), z = zoom.of(Math.min(6 * dpr, fits(box) * (one ? .8 : 1)), fits(plan)), mid = stretch(canvas, z, f), spare = Math.max(0, (f.h * dpr / z - h) / 2);
    const y = one ? mid.y - box.h / 2 + box.h - box.foot - h + shown.foot : mid.y - h / 2; return { x: Math.round(mid.x - w / 2), y: Math.round(Math.min(mid.y - h / 2 + spare, Math.max(mid.y - h / 2 - spare, y))) };
  }
  function floor(to, w, h, feet) {
    const [x, y] = land.still ? [0, 0] : gone; lay(to, land.tile(), x, y, w, h);
    const open = Number((live ?? shown).flat); if (open && land.sky) { to.fillStyle = land.sky; to.fillRect(0, 0, w, Math.round((feet - 5) * open)); }
  }
  function paint() {
    const { w, h, foot, views, main = 0 } = shown, at = measure(), place = at.y + h - foot; if (glide === null) glide = stood - place; at.y += Math.round(glide); stood = at.y + h - foot;
    floor(g, canvas.width, canvas.height, at.y + h - foot);
    if (live) stamp(g, live, live.w, live.h, inks, land.shadow, at.x + (w - live.w) / 2, at.y + h - foot - live.h + live.foot);
    else views.forEach((frames, i) => stamp(g, frames[k % frames.length], w, h, inks, land.shadow, at.x + plan.spots[i][0], at.y + plan.spots[i][1]));
    if (real.width !== w || real.height !== h) { real.width = w; real.height = h; real.style.width = `${w}px`; real.style.height = `${h}px`; } const f = free(); real.parentElement.hidden = Math.max(w / f.w, h / f.h) > TIGHT;
    floor(small, w, h, h - foot); if (live) stamp(small, live, live.w, live.h, inks, land.shadow, (w - live.w) / 2, h - foot - live.h + live.foot); else stamp(small, views[main][k % views[main].length], w, h, inks, land.shadow, 0, 0);
    onframe(k, shown.ms.length);
  }
  const ready = () => Math.min(...shown.views.map((v) => v.length));      // a long scene plays while it is still being drawn: don't run past what is ready
  function step(by) { const n = shown.ms.length, to = (k + by + n) % n; if (to >= ready()) return false; k = to; const [x, y] = (live ?? shown).go?.[k] ?? [0, 0]; gone = [gone[0] + x * by, gone[1] + y * by]; dirty = true; return true; }
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(200, now - last); last = now;
    if (shown && awake) { if (playing) { wait += dt; while (wait >= shown.ms[k]) { const spent = shown.ms[k]; if (!step(1)) { wait = 0; break; } wait -= spent; } } if (glide) { glide *= Math.exp(-dt / 70); if (Math.abs(glide) < .5) glide = 0; dirty = true; } if (dirty) { dirty = false; paint(); } }
    requestAnimationFrame(tick);
  });
  window.addEventListener('resize', () => { dirty = true; });

  return {
    /** clip: { w, h, foot, room: { w, h, foot } for all cameras, views: [frames of a direction, …], main - which direction to show small, across, ms: [], go: [[x, y], …], flat, colors }. keep - go on from the same frame. */
    show(clip, keep) { if (live) glide = null; shown = clip; live = null;      // let go at another camera tilt: the place under the animal is different, so move there smoothly
      plan = arrange(clip); inks = inksOf(clip.colors); if (!keep || k >= ready()) { k = 0; wait = 0; } dirty = true; },
    /** Which of the directions is under this point of the window: the nearest one. */
    at(x, y) { const r = canvas.getBoundingClientRect(), at = measure(), px = (x - r.left) / r.width * canvas.width, py = (y - r.top) / r.height * canvas.height, far = plan.spots.map(([a, b]) => Math.hypot(at.x + a + shown.w / 2 - px, at.y + b + shown.h / 2 - py)); return far.indexOf(Math.min(...far)); },
    /** While the animal is being turned: { w, h, foot, px, shadow, go, flat } instead of ready frames, until the next show. flat from 0 to 1 - how much sky is visible while the camera tilts. */
    turn(view) { live = view; dirty = true; },
    colors(list) { inks = inksOf(list); dirty = true; },
    land(next) { land = next; dirty = true; },
    play(on) { playing = on; }, sleep(on) { awake = !on; dirty = true; }, seek(n) { step(n - k); }, step, redraw() { dirty = true; }, frame: () => k,
  };
}
