// The colors of the animal: one palette for all frames, and every base color has a far leg shade, a shadow, a light and an outline. Pure math, no 3D.
import { far, toLab, toRgb } from './color.js';
import { limit } from './limit.js';
export const TONES = 4;                      // shades of a base color: far leg, shadow, the color itself, light
export const NIGHT = [18, 14, 30], DIM = 90; // shadow on the ground: color and opacity out of 255
const WORN = 3;                            // base colors for gear on top of the animal's own: otherwise a saddle takes colors from the fur and gets lost in it
/** Whether this is gear in the tag shot: the animal, the near leg and the far leg are marked differently. */
export const isGear = (red) => red > 40 && red < 90;

/** Which colors are in the shots and how much of each: [{ lab, n }], most frequent first. gear - count the gear or the animal itself. */
function count(shots, gear) {
  const seen = new Map();
  for (const s of shots) for (let i = 0; i < s.color.length; i += 4 * (gear ? 1 : 3)) if (s.color[i + 3] > 200 && isGear(s.tag[i]) === gear) { const k = (s.color[i] >> 2) << 12 | (s.color[i + 1] >> 2) << 6 | s.color[i + 2] >> 2; seen.set(k, (seen.get(k) ?? 0) + 1); }
  return [...seen].map(([k, n]) => ({ lab: toLab((k >> 12) * 4 + 2, (k >> 6 & 63) * 4 + 2, (k & 63) * 4 + 2), n })).sort((a, b) => b.n - a.n);
}
/** Reduce the colors to a few base colors: first the most different ones, then each moves to the middle of its group. */
function gather(dots, most) {
  if (!dots.length) return [];
  const all = dots.reduce((a, d) => a + d.n, 0), picks = [dots[0].lab], solid = dots.filter((d) => d.n > all * .0015);
  while (picks.length < Math.min(most, solid.length)) picks.push(solid.reduce((best, d) => { const v = Math.min(...picks.map((p) => far(p, d.lab))) * d.n ** .35; return v > best.v ? { v, lab: d.lab } : best; }, { v: -1 }).lab);
  let base = picks.map((p) => p.slice());
  for (let turn = 0; turn < 12; turn++) {
    const sum = base.map(() => [0, 0, 0, 0]);
    for (const { lab, n } of dots) { const q = closest(base, lab); lab.forEach((c, i) => { sum[q][i] += c * n; }); sum[q][3] += n; }
    base = base.map((b, i) => (sum[i][3] ? sum[i].slice(0, 3).map((c) => c / sum[i][3]) : b));
  }
  for (let i = 0; i < base.length; i++) for (let k = base.length - 1; k > i; k--) if (far(base[i], base[k]) < .0032) base.splice(k, 1);      // base colors that look almost the same flicker, one is enough
  return base;
}
const closest = (base, lab, from = 0, to = base.length) => { let q = from; for (let i = from + 1; i < to; i++) if (far(base[i], lab) < far(base[q], lab)) q = i; return q; };

/** The animal's palette from several shots: the colors of the coat, then the colors of the gear, and for each a shadow, a light and an outline. only - a ready palette: use nothing but its colors. */
export function makePalette(shots, most, { eye = 'dark', only = null } = {}) {
  const dots = count(shots, false), fur = gather(dots, most), base = [...fur, ...gather(count(shots, true), WORN)], all = dots.reduce((a, d) => a + d.n, 0), mean = dots.reduce((a, d) => a + d.lab[0] * d.n, 0) / all;
  const share = fur.map(() => 0); for (const { lab, n } of dots) share[closest(fur, lab)] += n / all;      // how much of the animal each base color covers
  // A dark animal is lightened a little, otherwise its face merges with the outline; a black base color is raised even more, otherwise you can't tell the legs of a black horse apart.
  const up = Math.max(0, .5 - mean) * .55, paints = base.map(([L, a, b], i) => (i < fur.length ? toRgb([L + up + Math.max(0, .36 - L - up) * .35, a, b]) : toRgb([L, a, b])));
  // The eye stays out of the color count, it has three colors of its own: pupil, iris, glint. A bright iris is the richest color of the real eye, 'warm' is the same but darker (brown), 'dark' is an all dark eye.
  let own = null; for (const s of shots) for (let i = 0; i < s.tag.length; i += 4) if (s.tag[i + 1] > 128 && s.color[i + 3] > 200) { const lab = toLab(s.color[i], s.color[i + 1], s.color[i + 2]), v = Math.hypot(lab[1], lab[2]); if (!own || v > own.v) own = { v, lab }; }
  const iris = own && (eye === 'dark' ? [.13, 0, -.012] : [Math.max(eye === 'warm' ? .62 : .78, own.lab[0]), own.lab[1] * 1.2, own.lab[2] * 1.2]);
  return mix({ base, fur: fur.length, share, only, paints, iris: iris && toRgb(iris), eye: own ? base.length * TONES : -1, line: base.length * TONES + (own ? 3 : 0), near: new Map(), quick: { keys: new Int32Array(1 << ROOM).fill(-1), picks: new Uint8Array(1 << ROOM) }, colors: [] });
}

/** Finished colors in order: four shades for every base color, then the eye, then the outlines. When a color in paints or iris changes, call this again. The frames don't have to be redone. */
export function mix(palette) {
  const labs = palette.paints.map((c) => toLab(...c)), ramp = ([L, a, b]) => [[L * .6, a * .8 - .004, b * .6 - .022], [L * .74, a * .95 - .004, b * .8 - .016], [L, a, b], [Math.min(.98, L * 1.13 + .015), a * .97, b * 1.02 + .008]].map(toRgb);
  palette.colors = [...labs.flatMap(ramp), ...(palette.iris ? [toRgb([.13, 0, -.012]), palette.iris, toRgb([.97, 0, .005])] : []), ...labs.map(([L, a, b]) => toRgb([Math.min(.3, L * .42), a * .7, b * .6 - .014]))];
  return palette.only ? limit(palette, TONES) : palette;
}

/** Which base color gets which custom color: [{ from, to }], from - what the base color was. When the palette is worked out again, a custom color lands on the closest one; from 'eye' is the iris. */
function seat(palette, mine) {
  const fresh = palette.paints.map((c) => toLab(...c)), taken = {};
  for (const { from, to } of mine) {
    if (from === 'eye') { taken.eye = to; continue; }
    const lab = toLab(...from), near = fresh.map((c, i) => ({ i, v: far(c, lab) })).filter(({ i, v }) => v < .012 && !(i in taken)).sort((a, b) => a.v - b.v)[0];
    if (near) taken[near.i] = to;
  }
  return taken;
}
/** The visitor's own colors: mine - any, instead of the animal's; pins - picked from a ready palette. */
export function repaint(palette, mine, pins = []) {
  palette.pins = seat(palette, pins); const { eye, ...paints } = seat(palette, mine);
  if (eye && palette.iris) palette.iris = eye; for (const [i, c] of Object.entries(paints)) palette.paints[i] = c;
  return mix(palette);
}
/** What the swatches show: the main shade of every base color and the iris. */
export const faces = (palette) => ({ paints: palette.paints.map((_, i) => palette.colors[i * TONES + 2]), iris: palette.iris && palette.colors[palette.eye + 1] });

/** How much of the animal each color covers: { "r,g,b": from 0 to 1 }. */
export function busy(palette) { const all = new Map(); faces(palette).paints.forEach((c, i) => all.set(c.join(), (all.get(c.join()) ?? 0) + (palette.share[i] ?? 0))); return all; }

const ROOM = 16;                           // how many colors the quick table remembers, a power of two
/** The number of the closest base color: coat colors for the animal, its own for the gear. It is asked for every sample of every frame, so the last answers lie in a plain table and only a new color is looked up. */
export function nearest(palette, r, g, b, gear) {
  const k = (gear ? 1 << 24 : 0) | r << 16 | g << 8 | b, at = Math.imul(k, 0x9E3779B1) >>> 32 - ROOM, { keys, picks } = palette.quick; if (keys[at] === k) return picks[at];
  let q = palette.near.get(k); if (q === undefined) { q = gear ? closest(palette.base, toLab(r, g, b), palette.fur) : closest(palette.base, toLab(r, g, b), 0, palette.fur); palette.near.set(k, q); }
  keys[at] = k; picks[at] = q; return q;
}
