// Eyes of a pixel animal: remove the real eye, which jumps around on such a grid, and put a drawn one in its place.
import { TONES } from './palette.js';
export const HOLE = 30000;                       // a pixel where nothing but the eye is visible: the fur next to it will give the color
/** A place for the eye: paint the holes and the rim of the real eye with the fur around it, otherwise it sticks out from behind the drawn one and keeps changing shape. */
export function socket(cells, w, h, seen, lids, palette, part, r) {
  const near = new Uint8Array(w * h), dark = (c) => palette.base[Math.floor(c / TONES)][0] < .42;
  for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) if (seen[y * w + x] + lids[y * w + x] > part) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) near[(y + j) * w + x + i] = 1;
  const fur = palette.base[0][0] > .5, todo = [];
  for (let k = 0; k < cells.length; k++) if (cells[k] === HOLE || (near[k] && fur && cells[k] >= 0 && dark(cells[k]))) todo.push(k);
  for (const k of todo) cells[k] = HOLE;
  for (let turn = 0; turn < 6 * r && todo.some((k) => cells[k] === HOLE); turn++) {
    const fill = todo.filter((k) => cells[k] === HOLE).map((k) => { const n = [1, -1, w, -w, w + 1, w - 1, 1 - w, -1 - w].map((d) => cells[k + d]).filter((c) => c >= 0 && c !== HOLE); return [k, n.sort((a, b) => n.filter((c) => c === b).length - n.filter((c) => c === a).length)[0]]; });
    for (const [k, c] of fill) if (c !== undefined) cells[k] = c;
  }
  for (const k of todo) if (cells[k] === HOLE) cells[k] = 1;
}

// 0 - pupil, 1 - iris, 2 - glint: upper left, where the light comes from.
// A large eye has a dark lid and a slit pupil; 3 - leave the pixel under it alone.
const MARK = { 2: [2, 1, 1, 0], 3: [0, 0, 0, 2, 0, 1, 1, 0, 1], 4: [3, 0, 0, 0, 2, 1, 0, 1, 1, 1, 0, 1, 3, 1, 1, 3] };
/** An eye larger than four pixels: dark lid and rim, iris, round pupil, glint. */
function round(size) {
  const c = (size - 1) / 2, r = size / 2; return Array.from({ length: size * size }, (_, k) => { const x = ((k % size) - c) / r, y = (Math.floor(k / size) - c) / r, d = Math.hypot(x, y); return d > 1 ? 3 : Math.hypot(x + .3, y + .3) < .3 ? 2 : d > (y < 0 ? .66 : .84) || Math.hypot(x * 1.1, y) < .42 ? 0 : 1; });
}
const LEAST = 3;                           // with fewer samples than this the eye is not visible
/** The eye is drawn as a mark: its place comes from the model, not from the picture, otherwise it jumps. Neighboring frames decide together whether it is visible: right at the limit it would blink. Closed by a lid, it is a dash. big - side of the mark, 1 is a single pixel. */
export function eyes(list, loop, ink, big, least = LEAST) {
  const n = list.length, WEIGHT = [1, 2, 3, 2, 1], short = loop && n <= 12;      // in a short loop (walk, run) the head doesn't turn, so all frames decide at once
  const near = (i) => (short ? list.map((_, j) => [j, 1]) : WEIGHT.map((k, d) => { const j = i + d - 2; return loop ? [((j % n) + n) % n, k] : [Math.min(n - 1, Math.max(0, j)), k]; }));
  const mean = (i, e, of) => { const some = near(i); return some.reduce((a, [j, k]) => a + k * of(list[j], e), 0) / some.reduce((a, [, k]) => a + k, 0); }, open = (f, e) => f.open[e], any = (f, e) => f.open[e] + f.lid[e];
  /** How much of the eye lands on the animal and not past its edge: when the animal looks away, a cut-off piece would stick out from behind the cheek and flicker. */
  const fits = ({ w, h, cells, eyes: spots }, e) => { const s = spots[e]; if (!s || big < 2) return 1; const x = Math.round(s.x - big / 2), y = Math.round(s.y - big / 2); let n = 0; for (let k = 0; k < big * big; k++) { const a = x + (k % big), b = y + Math.floor(k / big); if (a >= 0 && b >= 0 && a < w && b < h && cells[b * w + a] >= 0) n++; } return n / (big * big); };
  return list.map((f, i) => {
    const { w, h, cells, eyes: spots } = f, put = (x, y, c) => { if (c < 3 && x >= 0 && y >= 0 && x < w && y < h && cells[y * w + x] >= 0) cells[y * w + x] = ink + c; };
    const shown = spots.map((s, e) => s && mean(i, e, any) >= least && mean(i, e, fits) >= .55);
    // A narrow face from the front: large eyes would merge into glasses, so there they are one pixel smaller and at least a pixel apart.
    const tight = big > 2 && shown[0] && shown[1] && Math.abs(spots[0].x - spots[1].x) < big + 2 && Math.abs(spots[0].y - spots[1].y) < big, size = tight ? big - 1 : big, at = spots.map((s) => s && Math.round(s.x - size / 2));
    if (tight) { const [l, r] = at[0] <= at[1] ? [0, 1] : [1, 0]; for (let turn = 0; at[r] - at[l] < size + 1; turn++) if (turn % 2) at[l]--; else at[r]++; }
    // Squinting or barely in sight: only a couple of samples of the eye are left, and they come and go from frame to frame. In a short loop the average decides, otherwise the animal would blink at every step. An eye that is open in most frames and vanishes together with its lid is behind a horn or an ear, that is not a blink either.
    const lidded = (e) => { const usual = mean(i, e, open); if (short && usual < 2 * least) return usual < .6 * least && mean(i, e, any) - usual >= least; if (short && any(f, e) < mean(i, e, any) / 2) return false; return f.open[e] < least && f.lid[e] >= least && !(usual >= .6 * least && f.open[e] >= usual / 2); };
    const shut = (e) => lidded(e) && (!shown[1 - e] || lidded(1 - e));      // in a turn only the lid of the far eye is visible: both eyes blink together, so it is open
    spots.forEach((s, e) => {
      if (!shown[e]) return;
      const x = at[e], y = Math.round(s.y - size / 2);
      if (shut(e)) { for (let j = 0; j < Math.max(1, Math.round(size / 5)); j++) for (let k = 0; k < Math.max(2, size); k++) put(x + k, Math.floor(s.y) + j, 0); return; }
      if (size < 2) return put(Math.floor(s.x), Math.floor(s.y), 1);
      const mark = MARK[size] ??= round(size), spot = (k) => [x + (k % size), y + Math.floor(k / size)], inside = ([a, b]) => a >= 0 && b >= 0 && a < w && b < h && cells[b * w + a] >= 0;
      const whole = mark.every((c, k) => c === 3 || inside(spot(k)));      // the far eye is cut by the edge of the face: the glint would stick out there as a white dot
      mark.forEach((c, k) => put(...spot(k), c === 2 && !whole ? 0 : c));
    });
    return f;
  });
}
