// Puts the ticked animations into one drawing with a shared frame size and hands it over as a file.
import { SIDES } from './sprites.js';
import { nightOf } from './ground.js';
import { aseprite } from './files/aseprite.js';
import { sheets } from './files/sheet.js';
import { godot } from './files/godot.js';
import { zip } from './files/zip.js';

export const give = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
/** Only the colors that are in the drawing, equal ones once. only - a ready palette: the file gets all of it in its own order, so you can keep drawing with it. */
function tidy(frames, colors, only) {
  const used = new Uint8Array(colors.length + 1), kinds = ['px', 'body', 'gear']; for (const f of frames) for (const k of kinds) if (f[k]) for (const c of f[k]) used[c] = 1;
  const next = new Uint8Array(colors.length + 1), left = only ? only.slice() : [], spot = new Map(left.map((c, i) => [c.join(), i + 1]));
  colors.forEach((c, i) => { if (!used[i + 1]) return; const k = c.join(); if (!spot.has(k)) spot.set(k, left.push(c)); next[i + 1] = spot.get(k); });
  for (const f of frames) for (const k of kinds) if (f[k]) f[k] = f[k].map((c) => next[c]);
  return left;
}

/** The drawing: { w, h, foot, title, extra, geared, frames: [{ px, body, gear, shadow, ms, steps }], tags, colors, night - color of the shadow, paces }. steps of a frame - the paws that landed in it: [{ paw, x, y }]. When alive() returns false, it stops and returns null. */
export async function compose({ sprites, steps, items, detail, sides, colors, only, title, extra, geared, layers, tick, alive }) {
  const lists = items.map((i) => sprites.frames(i, detail)), size = sprites.box(lists.flat(), sides), count = lists.reduce((a, l) => a + l.length, 0) * sides.length, frames = [], tags = [], paces = {};
  for (const [k, item] of items.entries()) {
    const marks = steps.mark(lists[k], item.loop);
    if (item.speed) paces[item.id] = sprites.pace(item.speed);
    for (const s of sides) {
      const from = frames.length, drawn = await sprites.draw(lists[k], s, size, { loop: item.loop, layers, alive, tick: (n) => tick?.(from + n, count) }); if (!drawn) return null;
      drawn.forEach((f, i) => frames.push({ ...f, gear: geared ? f.gear : null, ms: lists[k][i].ms, steps: marks[i].map(({ paw, at }) => { const [x, y] = sprites.spot(at, s, size); return { paw, x: Math.round(x), y: Math.round(y) }; }) }));
      tags.push({ name: sides.length > 1 ? `${item.id}_${SIDES[s]}` : item.id, clip: item.id, loop: Boolean(item.loop), from, to: frames.length - 1 });
    }
  }
  return { ...size, title, extra, geared, frames, tags, colors: tidy(frames, colors, only), night: nightOf(only), paces };
}
/** many - several animals in one archive. */
export const fileName = (kind, name, many) => (kind === 'godot' ? `${name}_godot.zip` : kind === 'aseprite' && !many ? `${name}.aseprite` : `${name}.zip`);
/** The files of one drawing: { name: Blob }, or null if it was stopped halfway. */
async function build({ kind, name, ...job }) {
  const art = await compose({ ...job, layers: kind === 'aseprite' }); if (!art) return null;
  return kind === 'aseprite' ? { [`${name}.aseprite`]: await aseprite(art) } : (kind === 'godot' ? godot : sheets)(art, name);
}
/** Build a file and hand it over. Returns its name, or null if it was stopped halfway. */
export async function gather(job) {
  const files = await build(job); if (!files) return null;
  const [blob] = Object.values(files), file = fileName(job.kind, job.name); give(job.kind === 'aseprite' ? blob : await zip(files), file); return file;
}
/** Several animals in one archive, a folder for each. list: [{ id, title, job() - what gather() takes, without kind }]. tick(how many are done, how many in all, title). */
export async function gatherAll({ kind, name, list, tick, alive }) {
  const all = {}, file = fileName(kind, name, true);
  for (const [i, { id, title, job }] of list.entries()) {
    tick(i, list.length, title); const what = await job(); if (!alive()) return null;
    const files = await build({ ...what, kind, alive, tick: (n, count) => tick(i + n / count, list.length, title) }); if (!files) return null;
    for (const [k, blob] of Object.entries(files)) all[`${id}/${k}`] = blob;
  }
  give(await zip(all), file); return file;
}
