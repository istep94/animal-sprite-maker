// Moves the animal's colors into a ready palette: every base color and every shade gets a color from the list, and nothing extra. Pure math.
import { far, toLab } from './color.js';

const TINT = 3;                            // hue matters more than lightness: a gray wolf should stay gray and not become the red that is closest in lightness
const rich = ([, a, b]) => Math.hypot(a, b);
const best = (list, cost) => { let q = null, v = Infinity; for (const p of list) { const c = cost(p); if (c < v) { v = c; q = p; } } return q && { p: q, cost: v }; };
/** A palette of only greens or grays: hue means nothing in it, look only at lightness. */
const hueOf = (P) => { const mid = [1, 2].map((i) => P.reduce((a, p) => a + p.lab[i], 0) / P.length), wide = Math.sqrt(P.reduce((a, p) => a + (p.lab[1] - mid[0]) ** 2 + (p.lab[2] - mid[1]) ** 2, 0) / P.length); return Math.min(1, wide / .09) ** 2; };
const ready = (only) => { const P = only.map((c) => ({ c, lab: toLab(...c) })); return { P, hue: hueOf(P), dark: P.reduce((a, p) => (p.lab[0] < a.lab[0] ? p : a)), pale: P.reduce((a, p) => (p.lab[0] > a.lab[0] ? p : a)) }; };

/** The main shade of every base color. want - colors of the animal, order - large ones first. */
function mains(P, hue, want, order) {
  const main = [];
  for (const i of order) {
    const me = want[i], done = main.map((m, k) => ({ m, was: want[k] })).filter(Boolean), plain = Math.max(0, 1 - rich(me) / .06);      // plain - how gray the color is: a gray one must not become vivid, nor a ginger one blue
    const against = (p) => Math.max(0, -(p.lab[1] * me[1] + p.lab[2] * me[2])) / Math.max(.03, rich(me)), tint = (p) => Math.hypot(p.lab[1] - me[1], p.lab[2] - me[2]);
    // Similar colors of the animal should stay similar: not only color with color is compared, but also the difference between colors. Otherwise a gray side comes out blue and a gray back brown.
    const apart = (p) => done.reduce((a, { m, was }) => a + (p.lab[1] - m.lab[1] - me[1] + was[1]) ** 2 + (p.lab[2] - m.lab[2] - me[2] + was[2]) ** 2, 0) / Math.max(1, done.length);
    const cost = (p) => far(p.lab, me, hue) + hue * (plain * Math.max(0, rich(p.lab) - rich(me)) ** 2 + (1 - plain) * 9 * against(p) ** 2 + apart(p));
    let mid = best(P, cost).p;
    if (done.some(({ m, was }) => m === mid && far(was, me) > .008)) mid = best(P.filter((p) => p === mid || (tint(p) < tint(mid) + .025 && !main.includes(p))), (p) => cost(p) + (p === mid ? .02 : 0)).p;      // two different base colors landed on one color: a white chest would merge with the side. Take the next one if it has the same hue
    main[i] = mid;
  }
  return main;
}
/** Shadows, light and outline for the main shade: [far leg, shadow, itself, light, outline]. ramp - the same five of the animal's color. If nothing fits, the main one stays. */
function tones(P, hue, dark, mid, ramp) {
  const shift = (t) => ramp[t].map((v, k) => mid.lab[k] + v - ramp[2][k]), find = (list, t, most) => { const b = best(list, (p) => far(p.lab, shift(t), hue)); return b && b.cost < most ? b.p : mid; };
  const darker = P.filter((p) => p.lab[0] < mid.lab[0] - .03), shade = find(darker, 1, .1), low = Math.min(.45, shade.lab[0]) - .02;
  return [find(darker, 0, .14), shade, mid, find(P.filter((p) => p.lab[0] > mid.lab[0] + .02), 3, .014), best(P.filter((p) => p.lab[0] < low), (p) => far(p.lab, ramp[4], hue * .3))?.p ?? dark];
}
/** Replace the finished colors of the palette (palette.colors: count per base color, then the eye and outlines) with colors from palette.only. palette.pins - what the visitor picked: { number of the base color or eye: color }. */
export function limit(palette, count) {
  const { P, hue: said, dark, pale } = ready(palette.only), hue = TINT * said, want = palette.colors.map((c) => toLab(...c)), out = [], n = palette.paints.length, { pins = {}, share, eye, line } = palette, pinned = (k) => pins[k] && P.find((p) => p.c.join() === pins[k].join());
  const main = mains(P, hue, palette.paints.map((_, i) => want[i * count + 2]), Array.from({ length: n }, (_, i) => i).sort((a, b) => (share[b] ?? 0) - (share[a] ?? 0)));
  main.forEach((mid, i) => { const five = tones(P, hue, dark, pinned(i) ?? mid, [...want.slice(i * count, (i + 1) * count), want[line + i]]); five.slice(0, count).forEach((p, t) => { out[i * count + t] = p; }); out[line + i] = five[count]; });
  if (eye >= 0) { const bright = want[eye + 1]; out[eye] = dark; out[eye + 1] = pinned('eye') ?? best(P, (p) => far(p.lab, bright, hue) + (p === dark && bright[0] > .4 ? 1 : 0)).p; out[eye + 2] = pale; }
  palette.colors = out.map((p) => p.c); return palette;
}
/** The ground in the same palette: the color closest in hue; than - darker (-1) or lighter (1) than this color, so the tufts can be seen; busy - how much of the animal each color covers: on ground of the same color you can't see it. */
export function snap(only, color, { than, way, busy } = {}) {
  const { P, hue } = ready(only), me = toLab(...color), base = than && toLab(...than), list = base ? P.filter((p) => (p.lab[0] - base[0]) * way > .03) : P;
  return best(list, (p) => far(p.lab, me, TINT * hue) + (busy?.get(p.c.join()) ?? 0))?.p.c ?? than ?? color;
}
