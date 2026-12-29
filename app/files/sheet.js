// PNG sheets and a description of their frames in the form Aseprite itself exports: Phaser, Unity and others read it.
export const USUAL = 4096, HUGE = 8192;           // not every phone shows anything larger than the first; the second is for Godot and for when a single animation doesn't fit otherwise

/** Every animation and direction starts a new row, long ones wrap. */
function layout({ w, h }, tags, side = USUAL) {
  const cols = Math.min(Math.floor(side / w), Math.max(...tags.map((t) => t.to - t.from + 1))), spots = new Map(); let row = 0;
  for (const t of tags) { for (let i = t.from; i <= t.to; i++) spots.set(i, [((i - t.from) % cols) * w, (row + Math.floor((i - t.from) / cols)) * h]); row += Math.ceil((t.to - t.from + 1) / cols); }
  return { tags, spots, wide: cols * w, tall: row * h };
}
/** Sheets of the drawing: one for everything; if it doesn't fit, one per animation; if that is still too much, one per direction. [{ name, tags, spots, wide, tall }] */
export function pages(art, name, side = USUAL) {
  const fits = (p) => p.tall <= side, all = layout(art, art.tags, side); if (fits(all)) return [{ ...all, name }];
  return [...new Set(art.tags.map((t) => t.clip))].flatMap((clip) => {
    const tags = art.tags.filter((t) => t.clip === clip), one = layout(art, tags, side); if (fits(one)) return [{ ...one, name: `${name}_${clip}` }];
    return tags.map((t) => { const p = layout(art, [t], side); return { ...(fits(p) ? p : layout(art, [t], HUGE)), name: `${name}_${t.name}` }; });
  });
}
const rgba = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, breath = () => new Promise((ok) => { setTimeout(ok); });
/** A sheet as a picture. layers - what to draw from bottom to top: [['shadow', colors], ['px', colors]], color number 0 is empty. */
export async function paint({ w, h, frames, colors }, { spots, wide, tall }, layers = [['px', [0, ...colors.map(rgba)]]]) {
  const c = document.createElement('canvas'); c.width = wide; c.height = tall; const g = c.getContext('2d'), image = new ImageData(w, h), px = new Uint32Array(image.data.buffer); let t = performance.now();
  for (const [i, spot] of spots) {
    px.fill(0); for (const [field, inks] of layers) { const from = frames[i][field]; for (let k = 0; k < from.length; k++) if (from[k]) px[k] = inks[from[k]]; } g.putImageData(image, ...spot);
    if (performance.now() - t > 24) { await breath(); t = performance.now(); }
  }
  const png = await new Promise((ok) => { c.toBlob(ok, 'image/png'); }); c.width = 0; if (!png) throw new Error('sheet is too big'); return png;
}
async function sheet(art, page) {
  const { w, h, foot, frames, night, paces } = art, { name, tags, spots, wide, tall } = page, order = [...spots.keys()], first = order[0], clips = new Set(tags.map((t) => t.clip)), dark = Boolean(frames[0].shadow);
  const json = { frames: order.map((i) => ({ filename: String(i - first), frame: { x: spots.get(i)[0], y: spots.get(i)[1], w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: frames[i].ms })),
    meta: { app: 'https://istep94.itch.io', image: `${name}.png`, ...(dark ? { shadowImage: `${name}_shadow.png` } : {}), format: 'RGBA8888', size: { w: wide, h: tall }, scale: '1', frameTags: tags.map((t) => ({ name: t.name, from: t.from - first, to: t.to - first, direction: 'forward' })),
      pivot: { x: w / 2, y: h - foot }, pixelsPerSecond: Object.fromEntries(Object.entries(paces).filter(([c]) => clips.has(c))), steps: order.flatMap((i) => frames[i].steps.map((s) => ({ frame: i - first, ...s }))) } };
  return { [`${name}.png`]: await paint(art, page), ...(dark ? { [`${name}_shadow.png`]: await paint(art, page, [['shadow', [0, rgba(night)]]]) } : {}), [`${name}.json`]: new Blob([JSON.stringify(json, null, 1)], { type: 'application/json' }) };
}
/** Files for the archive. */
export async function sheets(art, name) { const files = {}; for (const page of pages(art, name)) Object.assign(files, await sheet(art, page)); return files; }
