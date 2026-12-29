// A GIF of what is on screen: to show friends or put in a post. gifenc does the compression, the colors are exact, with no matching.
import { GIFEncoder } from '../lib/gifenc/gifenc.esm.js';
import { TILE, lay } from '../ground.js';
import { createStamp, edges, inksOf } from '../stamp.js';

const EDGE = 10, WIDE = 440, LONG = 110, MOST = 64;      // margins around the animal; width of the result; how many ground pixels have to pass before the pattern repeats; frames, if the loop has to repeat for that

/** A road whose end meets its start: repeat the loop several times and take a piece of ground exactly as long as the distance covered. */
function road(ms, go, loop) {
  const sum = go ? go.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]) : [0, 0], far = Math.max(...sum.map(Math.abs));
  if (!loop || far < 1) return { turns: 1, tile: [TILE, TILE], way: null };
  const turns = Math.max(1, Math.min(Math.round(LONG / far), Math.floor(MOST / ms.length))), way = sum.map((v) => (Math.abs(v * turns) < 24 ? 0 : Math.round(v * turns)));
  return { turns, way, tile: way.map((v) => Math.abs(v) || TILE) };
}

/** clip - as on the field, one direction: { w, h, foot, frames, ms, go, flat, loop, colors }. tick(done, total) - if it returns false, the work stops. */
export async function gif({ w, h, foot, frames, ms, go, flat, loop, colors }, land, tick) {
  const box = edges(frames, w), W = box.r - box.l + EDGE * 2, H = box.b - box.t + EDGE * 2, z = Math.max(1, Math.min(8, Math.floor(WIDE / W))), stamp = createStamp({ dots: land.clear }), inks = inksOf(colors), { turns, tile, way } = road(ms, go, loop), n = ms.length * turns;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), out = GIFEncoder(), palette = [land.shadow.slice(0, 3)], known = new Map(), index = new Uint8Array(W * z * H * z), feet = EDGE + h - foot - box.t;
  let gone = [0, 0], due = 0, spent = 0, t = performance.now();
  for (let i = 0; i < n; i++) {
    const k = i % ms.length; if (way) gone = way.map((v) => v * i / n); else if (go && i) gone = gone.map((v, a) => v + go[k][a]);
    g.clearRect(0, 0, W, H);
    if (!land.clear) { lay(g, land.tile(...tile), ...gone, W, H); if (flat && land.sky) { g.fillStyle = land.sky; g.fillRect(0, 0, W, feet - 5); } }
    stamp(g, frames[k], w, h, inks, land.shadow, EDGE - box.l, EDGE - box.t);
    const px = new Uint32Array(g.getImageData(0, 0, W, H).data.buffer);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = px[y * W + x]; let q = v >>> 24 ? known.get(v) : 0; if (q === undefined) { q = Math.min(255, palette.length); if (q === palette.length) palette.push([v & 255, v >> 8 & 255, v >> 16 & 255]); known.set(v, q); }
      const from = (y * z * W + x) * z; index.fill(q, from, from + z);
    }
    for (let y = 0; y < H; y++) for (let j = 1; j < z; j++) index.copyWithin((y * z + j) * W * z, y * z * W * z, (y * z + 1) * W * z);
    due += ms[k]; const delay = Math.max(20, Math.round((due - spent) / 10) * 10); spent += delay;      // GIF counts in hundredths of a second: the remainder moves on to the next frame
    out.writeFrame(index, W * z, H * z, { palette: palette.slice(), delay, transparent: land.clear, transparentIndex: 0, dispose: land.clear ? 2 : 1 });
    if (performance.now() - t > 40) { if (tick?.(i, n) === false) return null; await new Promise((ok) => { setTimeout(ok); }); t = performance.now(); }
  }
  out.finish(); return new Blob([out.bytes()], { type: 'image/gif' });
}
