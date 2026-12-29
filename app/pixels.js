// From a shot to a pixel frame: the base color of each pixel, three steps of light and the far leg, outline, shadow. Pure math, no 3D.
import { isGear, nearest, TONES } from './palette.js';
import { HOLE, eyes, socket } from './eyes.js';

const LIGHT = [-.42, .74, .52];             // light from the upper left, the same for every direction, as is usual in pixel art
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], ROUND = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const CHECK = .15;                          // how much dithering blurs the border between two shades
/** In a large frame a spot smaller than least pixels is not a marking but a crumb left by the faces: it flickers in motion. Give it to the color that surrounds it most. */
function sweep(cells, w, h, least) {
  const seen = new Uint8Array(w * h), spot = [];
  for (let start = 0; start < cells.length; start++) {
    if (seen[start] || cells[start] < 0) continue; const me = cells[start], around = new Map(); spot.length = 0; spot.push(start); seen[start] = 1;
    for (let i = 0; i < spot.length; i++) { const k = spot[i], x = k % w; for (const n of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) { if (n < 0 || n >= cells.length || cells[n] < 0) continue; if (cells[n] !== me) around.set(cells[n], (around.get(cells[n]) ?? 0) + 1); else if (!seen[n]) { seen[n] = 1; spot.push(n); } } }
    if (spot.length >= least || !around.size) continue; let best = me, most = 0; for (const [c, n] of around) if (n > most) { most = n; best = c; } for (const k of spot) cells[k] = best;
  }
}
/** From a shot to pixels: the base color and light step of each one, -1 is empty. reach - how many pixels around the eye to paint over its rim, crumb - remove spots smaller than this many pixels. dither - one shade passes into another as a checkerboard; it is tied to the body, not to the frame, otherwise it would flicker in a walk. */
export function toCells(shot, palette, dither, { reach, crumb } = { reach: 1, crumb: 0 }) {
  const { w, h, ss, color, normal, tag, shade } = shot, W = w * ss, H = h * ss, part = ss * ss / 16, cells = new Int16Array(w * h).fill(-1), leg = new Uint8Array(w * h), dressed = new Uint8Array(w * h), shadow = shade && new Uint8Array(w * h), seen = new Uint8Array(w * h), lids = new Uint8Array(w * h), total = { open: [0, 0], lid: [0, 0] }, votes = new Uint8Array(palette.base.length * TONES);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const push = dither ? ((x + y + shot.trunk[0] + shot.trunk[1]) & 1 ? CHECK : -CHECK) : 0; votes.fill(0); let full = 0, open = 0, lid = 0, back = 0, worn = 0, dim = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
      const o = ((H - 1 - y * ss - j) * W + x * ss + i) * 4;
      if (shade && shade[o + 3] > 128) dim++;
      if (color[o + 3] < 128) continue;
      const lit = LIGHT[0] * (normal[o] / 127.5 - 1) + LIGHT[1] * (normal[o + 1] / 127.5 - 1) + LIGHT[2] * (normal[o + 2] / 127.5 - 1) + push;
      const gear = isGear(tag[o]); full++; back += tag[o] > 128; worn += gear;
      if (tag[o + 1] > 128) { open++; total.open[tag[o + 1] > 200 ? 1 : 0]++; } else if (tag[o + 2] > 128) { lid++; total.lid[tag[o + 2] > 200 ? 1 : 0]++; } else votes[nearest(palette, color[o], color[o + 1], color[o + 2], gear) * TONES + (tag[o] > 128 ? 0 : lit > .74 ? 3 : lit > (tag[o] > 90 ? -.2 : .2) ? 2 : 1)]++;      // eyes() draws the eyes and lids, their colors must not get into the fur
    }
    if (shade) shadow[y * w + x] = dim > 6 * part;
    if (full < 7 * part) continue;
    let best = 0; for (let k = 1; k < votes.length; k++) if (votes[k] > votes[best]) best = k;
    cells[y * w + x] = votes[best] > part ? best : HOLE; seen[y * w + x] = open; lids[y * w + x] = lid; leg[y * w + x] = back * 2 > full; dressed[y * w + x] = worn * 2 > full;
  }
  if (palette.eye >= 0) socket(cells, w, h, seen, lids, palette, part, reach);
  const calm = cells.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : cells[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {       // a lone pixel of another color flickers in motion: give it to its neighbors
    const me = at(x, y); if (me < 0) continue;
    const near = ROUND.map(([a, b]) => at(x + a, y + b)).filter((n) => n >= 0); if (near.filter((n) => n === me).length > 1) continue;
    let top = me, most = 0; for (const n of near) { const c = near.filter((k) => k === n).length; if (c > most) { most = c; top = n; } }
    if (most >= 3) calm[y * w + x] = top;
  }
  if (crumb && !dither) sweep(calm, w, h, crumb);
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
  const out = new Uint8Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : cells[y * w + x]), fur = (c) => c >= 0 && !(palette.eye >= 0 && c >= palette.eye);
  const thick = (x, y) => gear[y * w + x] && ROUND.filter(([a, b]) => at(x + a, y + b) >= 0 && gear[(y + b) * w + x + a]).length > 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const me = cells[y * w + x];
    const edge = line && me >= 0 && !gear[y * w + x] ? SIDES.find(([a, b]) => fur(at(x + a, y + b)) && thick(x + a, y + b)) : undefined;      // the edge of a saddle on the back; a thin strap needs no outline, it would vanish
    const behind = line && leg[y * w + x] && SIDES.some(([a, b]) => { const n = at(x + a, y + b); return fur(n) && n % TONES > 0 && !leg[(y + b) * w + x + a]; });      // the far leg behind the near one: the seam gets the same line as the edge
    if (edge && fur(me)) out[y * w + x] = palette.line + Math.floor(at(x + edge[0], y + edge[1]) / TONES) + 1;
    else if (me >= 0) out[y * w + x] = behind && fur(me) ? palette.line + Math.floor(me / TONES) + 1 : me + 1;
    else if (line) { const n = SIDES.map(([a, b]) => at(x + a, y + b)).find(fur); if (n !== undefined) out[y * w + x] = palette.line + Math.floor(n / TONES) + 1; }
  }
  for (let more = 1; more < line; more++) {         // a large animal gets a thicker outline: one more pixel outward in the same color
    const was = out.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!was[y * w + x]) { const n = SIDES.map(([a, b]) => (x + a < 0 || y + b < 0 || x + a >= w || y + b >= h ? 0 : was[(y + b) * w + x + a])).find((c) => c > palette.line); if (n) out[y * w + x] = n; }
  }
  return out;
}

/** Consecutive frames of one direction to color numbers: px - the animal, shadow - the shadow under it, gear - where the gear is. line - thickness of the outline, darker than the color next to it, eye - side of the eye in pixels, least - how many samples are enough to count the eye as visible. */
export function pixelate(cells, palette, { line, loop, eye, least }) {
  const calm = settle(cells, loop);
  return (palette.eye >= 0 ? eyes(calm, loop, palette.eye, eye, least) : calm).map((f) => ({ px: ink(f, palette, line), shadow: f.shadow, gear: f.gear }));
}
