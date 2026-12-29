// Draw a frame of color indices on the canvas, with the shadow first and the animal on top.
export const inksOf = (colors) => new Uint32Array([0, ...colors.map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0)]);

/** Returns a drawing function that takes the destination, frame, frame size, base colors, shadow color and opacity (from the ground), and position. dots draws the shadow on every other pixel where partial transparency is unavailable. */
export function createStamp({ dots } = {}) {
  const c = document.createElement('canvas'), own = c.getContext('2d'); let image = null, px = null;
  return (g, { px: cells, shadow }, w, h, inks, [r, gr, b, thick], x, y) => {
    const shade = ((dots ? 255 : thick) << 24 | b << 16 | gr << 8 | r) >>> 0;
    if (!image || c.width !== w || c.height !== h) { c.width = w; c.height = h; image = new ImageData(w, h); px = new Uint32Array(image.data.buffer); }
    for (let i = 0; i < cells.length; i++) px[i] = cells[i] ? inks[cells[i]] : !shadow?.[i] ? 0 : !dots || (i % w + Math.floor(i / w)) % 2 ? shade : 0;
    own.putImageData(image, 0, 0); g.drawImage(c, x, y);
  };
}
/** Bounds of the artwork across all frames, including the shadow. */
export function edges(frames, w) {
  let l = 1e9, r = 0, t = 1e9, b = 0;
  for (const { px, shadow } of frames) for (let p = 0; p < px.length; p++) if (px[p] || shadow?.[p]) { const x = p % w, y = (p - x) / w; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  return { l, r: r + 1, t, b: b + 1 };
}
