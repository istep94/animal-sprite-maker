// From a shot to a pixel frame: the base color of each pixel, three steps of light and the far leg, outline, shadow. Pure math, no 3D.
import { isGear, nearest, TONES } from './palette.js';
import { HOLE, eyes, socket } from './eyes.js';

const LIGHT = [-.42, .74, .52];             // light from the upper left, the same for every direction, as is usual in pixel art
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const CHECK = .15;                          // how much dithering blurs the border between two shades
/** In a large frame a spot smaller than least pixels is not a marking but a crumb left by the faces: it flickers in motion. Give it to the color that surrounds it most. */
function sweep(cells, w, h, least) {
  const seen = new Uint8Array(w * h), spot = new Int32Array(w * h);
  for (let start = 0; start < cells.length; start++) {
    if (seen[start] || cells[start] < 0) continue; const me = cells[start]; let size = 1; spot[0] = start; seen[start] = 1;
    for (let i = 0; i < size; i++) {
      const k = spot[i], x = k % w;
      if (x && cells[k - 1] === me && !seen[k - 1]) { seen[k - 1] = 1; spot[size++] = k - 1; }
      if (x < w - 1 && cells[k + 1] === me && !seen[k + 1]) { seen[k + 1] = 1; spot[size++] = k + 1; }
      if (k >= w && cells[k - w] === me && !seen[k - w]) { seen[k - w] = 1; spot[size++] = k - w; }
      if (k + w < cells.length && cells[k + w] === me && !seen[k + w]) { seen[k + w] = 1; spot[size++] = k + w; }
    }
    if (size >= least) continue; const around = new Map();      // only a crumb needs to know its neighbors, and there are few of those
    for (let i = 0; i < size; i++) { const k = spot[i], x = k % w; for (const n of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (n >= 0 && n < cells.length && cells[n] >= 0 && cells[n] !== me) around.set(cells[n], (around.get(cells[n]) ?? 0) + 1); }
    let best = me, most = 0; for (const [c, n] of around) if (n > most) { most = n; best = c; } for (let i = 0; i < size; i++) cells[spot[i]] = best;
  }
}
/** A lone pixel of another color flickers in motion: give it to its neighbors. */
function lonely(cells, w, h) {
  const calm = cells.slice(), near = new Int16Array(8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, me = cells[k]; if (me < 0) continue;
    if ((x + 1 < w && cells[k + 1] === me) + (x > 0 && cells[k - 1] === me) + (y + 1 < h && cells[k + w] === me) + (y > 0 && cells[k - w] === me) > 1) continue;      // almost every pixel leaves here
    let same = 0; for (let d = 0; d < 8 && same < 2; d++) { const a = x + ROUND[d][0], b = y + ROUND[d][1]; near[d] = a < 0 || b < 0 || a >= w || b >= h ? -1 : cells[b * w + a]; if (near[d] === me) same++; } if (same > 1) continue;
    let top = me, most = 0; for (let d = 0; d < 8; d++) { if (near[d] < 0) continue; let c = 0; for (let e = 0; e < 8; e++) if (near[e] === near[d]) c++; if (c > most) { most = c; top = near[d]; } }
    if (most >= 3) calm[k] = top;
  }
  return calm;
}
const GLOW = LIGHT.map((c) => Float64Array.from({ length: 256 }, (_, v) => c * (v / 127.5 - 1)));      // the light of a face by its direction, ready for every byte of the shot
/** From which pixel to which there is anything in a row of the frame: ss lines of the shot starting at from. */
function filled(paint, dark, W, from, ss) {
  let l = W, r = 0;
  for (let j = 0; j < ss; j++) {
    const o = from + j * W; let a = 0, b = W;
    if (dark) { while (a < l && !(paint[o + a] | dark[o + a])) a++; while (b > r && !(paint[o + b - 1] | dark[o + b - 1])) b--; } else { while (a < l && !paint[o + a]) a++; while (b > r && !paint[o + b - 1]) b--; }
    l = Math.min(l, a); r = Math.max(r, b);
  }
  return [Math.floor(l / ss), Math.ceil(r / ss)];
}
const words = (a) => new Uint32Array(a.buffer, a.byteOffset, a.length >> 2);
/** From a shot to pixels: the base color and light step of each one, -1 is empty. reach - how many pixels around the eye to paint over its rim, crumb - remove spots smaller than this many pixels. dither - one shade passes into another as a checkerboard; it is tied to the body, not to the frame, otherwise it would flicker in a walk. */
export function toCells(shot, palette, dither, { reach, crumb } = { reach: 1, crumb: 0 }) {
  const { w, h, ss, color, normal, tag, shade } = shot, W = w * ss, H = h * ss, part = ss * ss / 16, cells = new Int16Array(w * h).fill(-1), leg = new Uint8Array(w * h), dressed = new Uint8Array(w * h), shadow = shade && new Uint8Array(w * h), seen = new Uint8Array(w * h), lids = new Uint8Array(w * h), total = { open: [0, 0], lid: [0, 0] };
  const votes = new Uint8Array(palette.base.length * TONES), cast = new Uint8Array(ss * ss), [gx, gy, gz] = GLOW, paint = words(color), dark = shade && words(shade);
  for (let y = 0; y < h; y++) for (let [x, end] = filled(paint, dark, W, (H - (y + 1) * ss) * W, ss); x < end; x++) {      // most of the frame is empty
    const first = (H - 1 - y * ss) * W + x * ss, push = dither ? ((x + y + shot.trunk[0] + shot.trunk[1]) & 1 ? CHECK : -CHECK) : 0, k = y * w + x; let full = 0, open = 0, lid = 0, back = 0, worn = 0, dim = 0, kinds = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
      const o = (first - j * W + i) * 4;
      if (shade && shade[o + 3] > 128) dim++;
      if (color[o + 3] < 128) continue;
      const red = tag[o], gear = isGear(red); full++; if (red > 128) back++; if (gear) worn++;
      if (tag[o + 1] > 128) { open++; total.open[tag[o + 1] > 200 ? 1 : 0]++; } else if (tag[o + 2] > 128) { lid++; total.lid[tag[o + 2] > 200 ? 1 : 0]++; } else {      // eyes() draws the eyes and lids, their colors must not get into the fur
        const lit = gx[normal[o]] + gy[normal[o + 1]] + gz[normal[o + 2]] + push, vote = nearest(palette, color[o], color[o + 1], color[o + 2], gear) * TONES + (red > 128 ? 0 : lit > .74 ? 3 : lit > (red > 90 ? -.2 : .2) ? 2 : 1);
        if (!votes[vote]++) cast[kinds++] = vote;
      }
    }
    let best = 0; for (let i = 0; i < kinds; i++) { const v = cast[i]; if (votes[v] > votes[best] || (votes[v] === votes[best] && v < best)) best = v; } const most = votes[best]; for (let i = 0; i < kinds; i++) votes[cast[i]] = 0;
    if (shade) shadow[k] = dim > 6 * part;
    if (full < 7 * part) continue;
    cells[k] = most > part ? best : HOLE; seen[k] = open; lids[k] = lid; leg[k] = back * 2 > full; dressed[k] = worn * 2 > full;
  }
  if (palette.eye >= 0) socket(cells, w, h, seen, lids, palette, part, reach);
  const calm = lonely(cells, w, h); if (crumb && !dither) sweep(calm, w, h, crumb);
  return { w, h, cells: calm, leg, gear: dressed, shadow, eyes: shot.eyes, ...total };
}

/** A pixel that changed for one frame and came back is flicker, not motion: keep its previous color. Legs and edges are left alone. */
function settle(list, loop) {
  const n = list.length, before = list.map((f) => f.cells);
  return list.map((f, i) => {
    if (n < 3 || (!loop && (i === 0 || i === n - 1))) return f;
    const a = before[(i + n - 1) % n], b = before[(i + 1) % n], cells = f.cells.slice();
    for (let k = 0; k < cells.length; k++) if (a[k] >= 0 && a[k] === b[k] && cells[k] >= 0 && cells[k] !== a[k] && !f.leg[k]) cells[k] = a[k];
    return { ...f, cells };
  });
}

/** Numbers of colors from palette.colors, shifted by one: 0 is empty. */
function ink({ w, h, cells, leg, gear }, palette, line) {
  const out = new Uint8Array(w * h), eye = palette.eye >= 0 ? palette.eye : 1e9, first = palette.line + 1, geared = gear.includes(1);
  const thick = (k) => { const x = k % w, y = (k - x) / w; let n = 0; for (const [a, b] of ROUND) if (x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && cells[k + b * w + a] >= 0 && gear[k + b * w + a]) n++; return n > 4; };
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) {
    const me = cells[k]; if (me >= 0) out[k] = me + 1; if (!line || me >= eye) continue;
    const r = x + 1 < w ? cells[k + 1] : -1, l = x > 0 ? cells[k - 1] : -1, d = y + 1 < h ? cells[k + w] : -1, u = y > 0 ? cells[k - w] : -1;
    if (me < 0) { if ((r & l & d & u) < 0) continue; const n = r >= 0 && r < eye ? r : l >= 0 && l < eye ? l : d >= 0 && d < eye ? d : u < eye ? u : -1; if (n >= 0) out[k] = first + Math.floor(n / TONES); continue; }
    if (geared && !gear[k]) {      // the edge of a saddle on the back; a thin strap needs no outline, it would vanish
      const n = r >= 0 && r < eye && gear[k + 1] && thick(k + 1) ? r : l >= 0 && l < eye && gear[k - 1] && thick(k - 1) ? l : d >= 0 && d < eye && gear[k + w] && thick(k + w) ? d : u >= 0 && u < eye && gear[k - w] && thick(k - w) ? u : -1; if (n >= 0) { out[k] = first + Math.floor(n / TONES); continue; }
    }
    if (leg[k] && ((r >= 0 && r < eye && r % TONES && !leg[k + 1]) || (l >= 0 && l < eye && l % TONES && !leg[k - 1]) || (d >= 0 && d < eye && d % TONES && !leg[k + w]) || (u >= 0 && u < eye && u % TONES && !leg[k - w]))) out[k] = first + Math.floor(me / TONES);      // the far leg behind the near one: the seam gets the same line as the edge
  }
  for (let more = 1; more < line; more++) {         // a large animal gets a thicker outline: one more pixel outward in the same color
    const was = out.slice();
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) if (!was[k]) { const r = x + 1 < w ? was[k + 1] : 0, l = x > 0 ? was[k - 1] : 0, d = y + 1 < h ? was[k + w] : 0, u = y > 0 ? was[k - w] : 0; if (r | l | d | u) out[k] = r >= first ? r : l >= first ? l : d >= first ? d : u >= first ? u : 0; }
  }
  return out;
}

/** What neighboring frames decide together: no flicker, the eyes are in place. After it every frame is painted on its own. */
export function steady(cells, palette, { loop, eye, least }) { const calm = settle(cells, loop); return palette.eye >= 0 ? eyes(calm, loop, palette.eye, eye, least) : calm; }
export const painted = (f, palette, { line }) => ({ px: ink(f, palette, line), shadow: f.shadow, gear: f.gear });
/** Consecutive frames of one direction to color numbers: px - the animal, shadow - the shadow under it, gear - where the gear is. line - thickness of the outline, darker than the color next to it, eye - side of the eye in pixels, least - how many samples are enough to count the eye as visible. */
export const pixelate = (cells, palette, pen) => steady(cells, palette, pen).map((f) => painted(f, palette, pen));
