// From a model and settings to frames: which poses to shoot, the size of the frame, the colors of the animal. The app and the files work only with this.
import { split } from './layers.js';
import { makePalette } from './palette.js';
import { painted, pixelate, steady, toCells } from './pixels.js';

export const SIDES = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];      // where the animal looks on screen; the number is an eighth of a turn
export const SIZES = [32, 48, 64, 96, 128, 256];
const EYES = { small: [1, 1, 1, 1, 2, 5], medium: [1, 2, 2, 3, 4, 8], big: [2, 3, 3, 4, 6, 11] };      // side of the eye in pixels for an animal of each size
/** A large animal is shot coarser, otherwise there are sixteen times more samples and the app freezes; the outline of the largest one is twice as thick. */
const grain = (size) => ({ ss: size > 160 ? 2 : size > 110 ? 3 : 4, line: size > 160 ? 2 : 1, reach: size > 160 ? 3 : size > 110 ? 2 : 1, crumb: size > 160 ? 12 : size > 110 ? 5 : 0 });
export const PITCH = { side: .12, three: .5, top: 1 }, FPS = { 4: 5, 6: 8, 8: 10, 12: 15 }, QUICK = .02, yaw = (side) => side * Math.PI / 4;      // no frame is shorter than QUICK: a GIF can't show it, and neither can most screens
const breath = () => new Promise((ok) => { setTimeout(ok); });

export function createSprites(stage, { stand, eye, gaze = 1, calm = [] }) {
  let look, pitch, ppm, palette, fine, known;
  /** Look settings. After them the previous frames are no longer valid. The colors always come from the same shot: size and camera don't change them. */
  function set(next) {
    known = new Map(); look = { ...next }; pitch = PITCH[look.view]; fine = grain(look.size); fine.pad = fine.line + Math.ceil(look.size / 96); stage.wear(look.gear); stage.head(look.head);
    const still = stage.poser.single(stand, 1, true), fair = stage.scale(64, PITCH.three), box = stage.cell(still, SIDES.map((_, i) => yaw(i)), PITCH.three, fair);
    palette = makePalette([1, 3, 6].flatMap((i) => stage.shoot(still, yaw(i), PITCH.three, fair, box, false, { ss: 4, keep: true })), look.colors, { eye, only: look.only });
    ppm = stage.scale(look.size, pitch);
    return palette;
  }
  /** Poses of an animation or a chain. detail - frames per short loop (walk, run), and long animations get a frame rate to match. */
  function frames(item, detail) {
    if (item.steps) return stage.poser.chain(item.steps, FPS[detail]);
    const long = stage.poser.long(item.id), rare = calm.includes(item.id) ? .4 : 1;
    return stage.poser.single(item.id, item.loop && long < 1.6 ? Math.min(detail, Math.max(4, Math.floor(long / QUICK))) : Math.max(4, Math.round(long * FPS[detail] * rare)), item.loop);
  }
  const brush = (ss = fine.ss) => ({ line: look.line ? fine.line : 0, eye: Math.round(EYES[look.eyes][SIZES.indexOf(look.size)] * gaze), least: Math.max(3, 3 * (look.size * ss / 256) ** 2) });
  const cells = (shot) => toCells(shot, palette, look.dither, fine);
  const box = (list, sides) => stage.cell(list, sides.map(yaw), pitch, ppm, look.shadow, fine);
  /** Frames of one direction as color numbers: [{ px, shadow, gear }, …]. Long work takes breaks; when alive() returns false, it stops and returns null.
      part - get the beginning while the rest is being drawn; layers - also the body and the gear apart. */
  async function draw(list, side, size, { loop, alive = () => true, tick, part, layers }) {
    const pen = { ...brush(), loop }, apart = layers && look.gear.length > 0, raw = [], naked = [], early = [];
    let t = performance.now();
    const rest = async () => { if (performance.now() - t > 24) { await breath(); if (!alive()) return false; t = performance.now(); } return true; };
    const finish = async (list) => { const out = []; for (const f of steady(list, palette, pen)) { if (!await rest()) return null; out.push(painted(f, palette, pen)); } return out; };
    const shoot = (from, n) => stage.shoot(list.slice(from, from + n), yaw(side), pitch, ppm, size, look.shadow, fine).map(cells);
    for (let from = 0, n = stage.room(size, look.shadow, fine); from < list.length; from += n) {
      if (performance.now() - t > 24) { tick?.(from); if (part) { const back = Math.max(0, early.length - 2); early.splice(back, 2, ...pixelate(raw.slice(back), palette, { ...pen, loop: false })); part(early); } await breath(); if (!alive()) return null; t = performance.now(); }
      raw.push(...shoot(from, n));
      if (apart) { stage.wear([]); naked.push(...shoot(from, n)); stage.wear(look.gear); }
    }
    const done = await finish(raw); if (!done || !apart) return done && done.map((f) => ({ ...f, body: f.px }));
    const bare = await finish(naked); return bare && bare.map((f, i) => ({ ...done[i], ...split(done[i], f, size.w, size.h) }));
  }
  /** The size of one frame for several animations together: [{ id, list }, …]. It takes a while, so it goes in parts, and each animation is measured once. */
  async function common(clips, sides, alive) {
    const whole = { side: 0, top: -9e9, low: 9e9 }, grow = (to, e) => { to.side = Math.max(to.side, e.side); to.top = Math.max(to.top, e.top); to.low = Math.min(to.low, e.low); }; let t = performance.now();
    for (const { id, list } of clips) {
      const key = `${id} ${list.length} ${sides}`; let got = known.get(key);
      if (!got) { got = { side: 0, top: -9e9, low: 9e9 }; const mine = known; for (let i = 0; i < list.length; i += 12) { grow(got, stage.extent(list.slice(i, i + 12), sides.map(yaw), pitch, look.shadow)); if (performance.now() - t > 12) { await breath(); if (!alive() || mine !== known) return null; t = performance.now(); } } known.set(key, got); }
      grow(whole, got);
    }
    return stage.around(whole, ppm, fine.pad);
  }
  /** One size for several camera tilts: the largest of each. A dozen poses is enough for a long animation. */
  const some = (list) => list.filter((_, i) => i % Math.ceil(list.length / 12) === 0), dense = (lean) => stage.scale(look.size, lean);
  const widest = (boxes) => { const most = (f) => Math.max(...boxes.map(f)), foot = most((b) => b.foot); return { w: most((b) => b.w), h: Math.ceil((most((b) => b.h - b.foot) + foot) / 8) * 8, foot }; };
  /** Room that fits the animal under any of the three cameras: with it the field keeps one scale and one ground line. */
  const room = (list) => widest(Object.values(PITCH).map((lean) => stage.cell(some(list), SIDES.map((_, i) => yaw(i)), lean, dense(lean), look.shadow, fine)));
  /** The animal at any angle, one frame at a time: side can be a fraction, lean - camera tilt. leans - which tilts will be needed: the frame has room for every turn, so it doesn't jump. */
  function turntable(list, leans = [pitch]) {
    const yaws = Array.from({ length: 16 }, (_, i) => yaw(i / 2)), ends = leans.map(dense), size = widest(leans.map((p, i) => stage.cell(some(list), yaws, p, ends[i], look.shadow, fine)));
    const thick = (lean) => (leans.length < 2 ? ends[0] : ends[0] + (ends[1] - ends[0]) * (lean - leans[0]) / (leans[1] - leans[0]));      // a tall model needs a different pixel density under different cameras: it changes along with the tilt
    let draft = fine, slow = 0;                        // a slow computer can't keep up with a large animal: while it is being turned, it is shot coarser, and the finished frames come out as fine as ever
    const seen = [], usual = (key) => [0, 1].map((e) => seen.map((c) => c[key][e]).sort((a, b) => a - b)[seen.length >> 1]);      // there are no neighboring frames here, so the last few shots decide together whether the eye is visible, otherwise it blinks
    return (frame, side, lean = pitch) => { const t = performance.now(), [one] = stage.shoot([frame], yaw(side), lean, thick(lean), size, look.shadow, draft).map((shot) => toCells(shot, palette, look.dither, draft)); seen.push({ open: one.open, lid: one.lid }); if (seen.length > 9) seen.shift(); const picture = { ...size, ...pixelate([{ ...one, open: usual('open'), lid: usual('lid') }], palette, { ...brush(draft.ss), loop: false })[0] }; if (draft.ss > 1 && seen.length > 2 && (slow = slow * .7 + (performance.now() - t) * .3) > 30) { draft = { ...fine, ss: 1 }; seen.length = 0; } return picture; };
  }
  /** The animal standing, small, under each camera: pictures for the buttons. */
  function views() {
    const still = stage.poser.single(stand, 1, true), pen = { line: look.line ? 1 : 0, eye: EYES[look.eyes][0], loop: false };
    return Object.fromEntries(Object.entries(PITCH).map(([name, lean]) => { const fair = stage.scale(28, lean), size = stage.cell(still, [yaw(7)], lean, fair, look.shadow); return [name, { ...size, flat: name === 'side', frame: pixelate(stage.shoot(still, yaw(7), lean, fair, size, look.shadow).map((s) => toCells(s, palette)), palette, pen)[0] }]; }));
  }
  /** How many screen pixels the animal travels in a second at a speed in meters: right and down. */
  const travel = (speed, side, lean = pitch) => [-Math.sin(yaw(side)) * speed * ppm, Math.cos(yaw(side)) * Math.sin(lean) * speed * ppm];
  return { set, frames, box, common, draw, turntable, room, views, travel, pace: (speed) => Math.round(Math.abs(speed) * ppm), tilt: () => Math.sin(pitch), spot: (p, side, size) => [size.w / 2 + (p.x * Math.cos(yaw(side)) - p.z * Math.sin(yaw(side))) * ppm, size.h - size.foot + ((p.x * Math.sin(yaw(side)) + p.z * Math.cos(yaw(side))) * Math.sin(pitch) - p.y * Math.cos(pitch)) * ppm] };
}
