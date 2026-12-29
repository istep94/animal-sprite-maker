// A try-out before saving: the animal runs after a butterfly across pixel ground, just as it would in a game. The camera follows it. Frames come ready, nothing is shot here.
import { lay } from './ground.js';
import { drawProps } from './props.js';
import { stretch } from './field.js';
import { createStamp, inksOf } from './stamp.js';

const EIGHTH = Math.PI / 4, BORED = 3.5;   // after how many seconds next to the butterfly the animal sits down
const WINGS = [['ff...ff', 'fwf.fwf', '.ffoff.', '.wf.fw.'], ['..f.f..', '..fof..', '..fof..', '..f.f..']], WING = { f: '#ffc26e', w: '#fff6ea', o: '#2a1a14' };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createChase(canvas, { free, zoom }) {
  const g = canvas.getContext('2d'), stamp = createStamp();
  let on = false, land = null, me = null, inks = null, last = 0, hand = null, moth = null, clock = 0, dust = [];
  // The animal: where it stands, where it is going (angle on the ground, 0 is toward us), what it is doing and which frame it is on.
  let x = 0, y = 0, aim = 0, side = 7, pace = 0, item = null, k = 0, spent = 0, calm = 0, shown = null, marks = new Map();

  const act = (next) => { if (item === next) return; item = next; k = 0; spent = 0; };
  const speedOf = (i) => me.sprites.pace(i.speed), tilt = () => (me.flat ? 1 : me.sprites.tilt());
  /** The butterfly leads: it follows the mouse or, while there is none, circles on its own, now closer, now farther. */
  function lure(dt) {
    const far = me.size * (1.15 + 1.05 * Math.sin(clock * .45)), to = hand ?? { x: Math.cos(clock * .55) * far * 1.3, y: Math.sin(clock * .55) * far }, soft = Math.min(1, dt * 9); if (me.flat) to.y = Math.min(to.y, -4);
    moth.x += (x + to.x - moth.x) * soft; moth.y += (y + to.y - moth.y) * soft;
  }
  /** Gain or lose speed and cover the distance. */
  function brake(dt, full) { pace += (full - pace) * Math.min(1, dt * (full < pace ? 11 : 7)); x -= Math.sin(aim) * pace * dt; y += Math.cos(aim) * (me.flat ? 0 : tilt()) * pace * dt; }
  /** What to do: close - stand, farther - walk, far - run. The thresholds differ for starting and stopping, otherwise the animal would twitch at the border. */
  function think(dt) {
    const dx = moth.x - x, dy = me.flat ? 0 : (moth.y - y) / tilt(), far = Math.hypot(dx, dy) / me.size, [sit, stay, up] = me.rest, resting = item === sit || item === stay, close = far < (item === me.walk || item === me.run ? .55 : .85);
    if (item === up) return;
    const want = me.flat ? (dx > 0 ? 6 : 2) * EIGHTH : Math.atan2(-dx, dy), off = wrap(want - aim), behind = close && far > .2 && Math.abs(off) > (item === me.stand ? 1.3 : .5);      // the butterfly is behind: turn to it on the spot
    if (close && !behind && pace > speedOf(me.walk) * .4) { act(me.walk); brake(dt, 0); return; }      // running at speed: slow to a walk first, then stop
    if (close && !behind) { pace = 0; if (!resting) { act(me.stand); calm += dt; if (sit && calm > BORED && me.library.ask(sit, side)) act(sit); } return; }
    calm = 0; if (resting) { act(up); return; }
    act(far > (item === me.run ? 1.05 : 1.5) ? me.run : me.walk);
    const most = dt * (item === me.run ? 6 : 4.5); aim = me.flat ? want : wrap(aim + Math.sign(off) * Math.min(Math.abs(off), most));
    const full = speedOf(item) * (behind ? .1 : Math.abs(off) > 1.4 ? .35 : 1); brake(dt, full);
    const now = wrap(aim - side * EIGHTH); if (Math.abs(now) > EIGHTH * .62) side = ((Math.round(aim / EIGHTH) % 8) + 8) % 8;
  }
  /** The next frame; dust where a paw landed. */
  function turn(dt) {
    const r = me.library.reel(item), moving = item === me.walk || item === me.run, rate = item === me.rest[2] && item ? 1.8 : moving ? Math.min(1.7, Math.max(.4, pace / speedOf(item))) : 1;
    spent += dt * 1000 * rate;
    while (spent >= r.list[k].ms) {
      spent -= r.list[k].ms; k++; if (k === r.list.length) { k = 0; if (item === me.rest[0]) { act(me.rest[1]); return; } if (item === me.rest[2]) { act(me.walk); return; } }
      if (moving) { if (!marks.has(item.id)) marks.set(item.id, me.steps.mark(r.list, true)); for (const s of marks.get(item.id)[k]) { const [a, b] = me.sprites.spot(s.at, side, r.size), n = item === me.run ? 5 : 2; for (let i = 0; i < n; i++) dust.push({ x: x + a - r.size.w / 2 + (i % 2 ? -i : i), y: y + b - r.size.h + r.size.foot, up: 5 + 5 * (i % 3), age: -.04 * i }); } }
    }
    const frames = me.library.ask(item, side, true); if (frames) shown = { frames, size: r.size, k }; else if (shown && moving) shown.k = (shown.k + 1) % shown.frames.length;      // while standing, wait for the frame without moving, otherwise the legs walk in place
  }
  function paint() {
    const dpr = window.devicePixelRatio || 1, f = free(), fit = Math.min(f.w, f.h) * dpr / me.size, z = zoom.of(Math.min(3 * dpr, fit / 3.6), fit / 1.8), mid = stretch(canvas, z, f), W = canvas.width, H = canvas.height, cx = Math.round(mid.x), cy = Math.round(mid.y + me.size * .3), left = Math.round(x) - cx, top = Math.round(y) - cy;
    lay(g, land.tile(), left, top, W, H); if (me.flat && land.sky) { g.fillStyle = land.sky; g.fillRect(0, 0, W, cy - 5); }
    const mx = Math.round(moth.x + 3 * Math.sin(clock * 5)) - left, my = Math.round(moth.y + 2 * Math.sin(clock * 7.3)) - top;
    g.fillStyle = land.shade; g.fillRect(mx - 1, Math.round(moth.y) - top + 9, 4, 1);
    drawProps(g, land, { left, top, W, H, line: cy + top, flat: me.flat }, () => {
      if (shown) stamp(g, shown.frames[shown.k % shown.frames.length], shown.size.w, shown.size.h, inks, land.shadow, cx - shown.size.w / 2, cy - shown.size.h + shown.size.foot);
      g.fillStyle = land.dust; for (const d of dust) if (d.age > 0) g.fillRect(Math.round(d.x) - left, Math.round(d.y - d.up * d.age * 2) - top, d.age < .22 ? 2 : 1, d.age < .22 ? 2 : 1);
    });
    WINGS[Math.floor(clock * 9) % 2].forEach((row, j) => [...row].forEach((c, i) => { if (WING[c]) { g.fillStyle = land.ink(WING[c]); g.fillRect(mx - 3 + i, my - 6 + j, 1, 1); } }));
    return z / dpr;
  }
  let scale = 1;
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (on) { clock += dt; lure(dt); think(dt); turn(dt); for (const d of dust) d.age += dt; dust = dust.filter((d) => d.age < .42); scale = paint(); }
    requestAnimationFrame(tick);
  });
  /** The mouse in ground pixels from the animal. */
  const point = (e) => { const f = free(), r = canvas.getBoundingClientRect(); hand = { x: (e.clientX - r.left - f.x - f.w / 2) / scale, y: (e.clientY - r.top - f.y - f.h / 2) / scale - me.size * .3 }; };
  canvas.addEventListener('pointermove', point); canvas.addEventListener('pointerdown', point); canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hand = null; });

  return {
    /** next: { sprites, library, steps, colors, size, flat, stand, walk, run, rest: [starts, keeps doing, finishes], side }. The second time it is the same run in a new look. */
    start(next) {
      const fresh = !on || me.walk.id !== next.walk.id || me.steps !== next.steps; me = next; inks = inksOf(next.colors); marks = new Map(); shown = null; if (me.flat) { side = next.side > 4 ? 6 : 2; aim = side * EIGHTH; }
      if (fresh) { if (!me.flat) { side = next.side; aim = side * EIGHTH; } pace = calm = 0; dust = []; moth = { x: x + me.size, y }; clock = 0; }
      item = next.stand; k = 0; spent = 0; on = true;
      for (const i of [next.walk, next.run, next.stand]) for (let s = 0; s < 8; s++) if (!me.flat || s === 2 || s === 6) me.library.ask(i, s);
    },
    stop() { on = false; hand = null; }, colors(list) { inks = inksOf(list); }, land(next) { land = next; },
  };
}
