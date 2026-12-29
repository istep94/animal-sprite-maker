// Smaller frames for the filmstrip and sheet. Each shows the full frame with its own margins on the same ground. Cache rendered frames.
import { lay } from './ground.js';
import { createStamp, inksOf } from './stamp.js';

const stamp = createStamp();
/** Scale the frame to fit within high screen pixels. Use an integer scale when enlarging and any scale that fits when shrinking. */
export const fitTo = (h, high) => { const z = high / h; return z >= 1 ? Math.floor(z) : z; };
/** set: { frames, w, h, colors, land }. Returns draw(target, index, x, y, scale), which returns false if the frame is not ready yet. */
export function createThumbs({ frames, w, h, colors, land }) {
  const done = new Map(), inks = inksOf(colors);
  return (g, i, x, y, z) => {
    if (!frames[i]) return false;
    if (!done.has(i)) { const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d'); lay(p, land.tile(), 0, 0, w, h); stamp(p, frames[i], w, h, inks, land.shadow, 0, 0); done.set(i, c); }
    g.imageSmoothingEnabled = z < 1; g.drawImage(done.get(i), x, y, Math.round(w * z), Math.round(h * z)); return true;
  };
}
