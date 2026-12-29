// An .aseprite file from the open format description (github.com/aseprite/aseprite, docs/ase-file-specs.md): colors as palette numbers, layers for the shadow, body and gear, a tag for every animation and direction, a colored frame where a paw landed.
import { DIM } from '../palette.js';
const STEP = [255, 194, 110], TINTS = [[230, 126, 58], [92, 158, 214], [120, 184, 92], [204, 98, 142], [226, 190, 74], [142, 118, 206]];

/** A growing buffer with little-endian numbers, as the format wants. */
function writer() {
  let b = new Uint8Array(1 << 12), v = new DataView(b.buffer), n = 0;
  const room = (k) => { if (n + k <= b.length) return; const next = new Uint8Array(Math.max(b.length * 2, n + k)); next.set(b); b = next; v = new DataView(b.buffer); };
  const me = {
    byte: (...list) => { room(list.length); for (const x of list) b[n++] = x; return me; },
    word: (...list) => { room(list.length * 2); for (const x of list) { v.setUint16(n, x & 65535, true); n += 2; } return me; },
    dword: (...list) => { room(list.length * 4); for (const x of list) { v.setUint32(n, x, true); n += 4; } return me; },
    raw: (bytes) => { room(bytes.length); b.set(bytes, n); n += bytes.length; return me; },
    zero: (k) => me.raw(new Uint8Array(k)),
    text: (s) => { const bytes = new TextEncoder().encode(s); return me.word(bytes.length).raw(bytes); },
    done: () => b.subarray(0, n),
  };
  return me;
}
const chunk = (type, w) => { const body = w.done(); return writer().dword(body.length + 6).word(type).raw(body).done(); };
const squeeze = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/** The drawing of a frame without empty edges: Aseprite stores it the same way. */
function trim(px, w, h) {
  let l = w, r = -1, t = h, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * w + x]) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (r < 0) return null;
  const out = new Uint8Array((r - l + 1) * (b - t + 1)); for (let y = t; y <= b; y++) out.set(px.subarray(y * w + l, y * w + r + 1), (y - t) * (r - l + 1));
  return { x: l, y: t, w: r - l + 1, h: b - t + 1, px: out };
}

/** Layers of the drawing from bottom to top: [name, field of the frame, opacity]. */
const layersOf = ({ title, extra = 'Gear', geared, frames }) => [...(frames[0].shadow ? [['Shadow', 'shadow', DIM]] : []), [title, 'body', 255], ...(geared ? [[extra, 'gear', 255]] : [])];

/** export.js builds art. In body and gear zero is empty, then the color number plus one; the shadow gets the last number of the palette, or the number of its color if it is already there. */
export async function aseprite(art) {
  const { w, h, frames, tags } = art, layers = layersOf(art), at = art.colors.findIndex((c) => c.join() === art.night.join()), dark = (at < 0 ? art.colors.length : at) + 1, colors = frames[0].shadow && at < 0 ? [...art.colors, art.night] : art.colors;
  const cel = async (px, layer) => { const c = trim(px, w, h); return c && chunk(0x2005, writer().word(layer, c.x, c.y).byte(255).word(2, 0).zero(5).word(c.w, c.h).raw(await squeeze(c.px))); };
  const cels = await Promise.all(frames.map(async (f) => (await Promise.all(layers.map(async ([, field], i) => {
    const c = await cel(field === 'shadow' ? f.shadow.map((v) => v * dark) : f[field], i);
    return c && field === 'body' && f.steps.length ? [c, chunk(0x2020, writer().dword(3).text(`step ${f.steps.map((s) => s.paw).join(' ')}`).byte(...STEP, 255))] : [c];      // the step mark is on the body: it shows on the timeline and in Aseprite's own export
  }))).flat().filter(Boolean)));
  const inks = writer().dword(colors.length + 1, 0, colors.length).zero(8).word(0).byte(0, 0, 0, 0); for (const [r, g, b] of colors) inks.word(0).byte(r, g, b, 255);
  const marks = writer().word(tags.length).zero(8), clips = [...new Set(tags.map((t) => t.clip))]; for (const t of tags) marks.word(t.from, t.to).byte(0).word(0).zero(6).byte(...TINTS[clips.indexOf(t.clip) % TINTS.length], 0).text(t.name);
  const first = [chunk(0x2007, writer().word(1, 0).dword(0).zero(8)), chunk(0x2019, inks), ...layers.map(([name, , dim]) => chunk(0x2004, writer().word(3, 0, 0, 0, 0, 0).byte(dim).zero(3).text(name))), chunk(0x2018, marks)];
  const body = writer();
  frames.forEach(({ ms }, i) => {
    const list = [...(i ? [] : first), ...cels[i]], size = 16 + list.reduce((a, c) => a + c.length, 0);
    body.dword(size).word(0xF1FA, list.length, ms).zero(2).dword(list.length); for (const c of list) body.raw(c);
  });
  const all = body.done(), head = writer().dword(all.length + 128).word(0xA5E0, frames.length, w, h, 8).dword(1).word(frames[0].ms).dword(0, 0).byte(0, 0, 0, 0).word(colors.length + 1).byte(1, 1).word(0, 0, 16, 16).zero(84).done();
  return new Blob([head, all], { type: 'application/octet-stream' });
}
