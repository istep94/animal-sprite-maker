// Sorts out what was given: where the character is, where its animations are, and whether this is something new or an addition to what is already open.
import { createShelf, PICTURE, unpack } from './shelf.js';
import { HOW, isModel, openModel } from './open.js';
import { graft } from './graft.js';
import { Unfit } from './unfit.js';

const SHORT = .1, many = (n) => (n === 1 ? '1 file' : `${n} files`);
const bare = (r) => { const skins = []; r.scene.traverse((o) => { if (o.isMesh) skins.push(o); }); for (const o of skins) { o.geometry.dispose(); o.removeFromParent(); } return r; };      // an animation needs only the bones: fifty identical bodies in memory are no use
/** The same character: Mixamo puts the whole of it into every animation if you download "With Skin". */
const same = (a, b) => a.body === b.body && Boolean(graft(b, a.scene));

/** files - what was given, before - the open model ({ body, moves, shelf }) or null, say(done, total). Returns { body, moves, shelf, note, added }: body - the character that was read, moves - files with animations for it, added - how many of them are new. */
export async function sort(files, before, say) {
  let given; try { given = await unpack(files); } catch { throw new Unfit('Couldn\'t open this .zip. Download it again, or unzip it and choose the files inside.'); }
  const models = given.filter((f) => isModel(f.name)), again = before && models.length > 0 && !models.some((f) => f.name === before.body.file.name), pictures = given.some((f) => PICTURE.test(f.name) || /\.(mtl|bin)$/i.test(f.name));
  if (!models.length && !(before && pictures)) throw new Unfit(pictures ? 'These are only pictures. Choose them together with the model.' : `${given.length === 1 ? `This tool can't open .${given[0].name.split('.').pop().slice(0, 8)} files` : 'There is no model in these files'}. ${HOW}`);
  const shelf = createShelf(given), read = []; for (const [i, f] of models.entries()) { if (models.length > 1) await say(i + 1, models.length); try { read.push(await openModel(f, shelf)); } catch (e) { if (models.length === 1) throw e; read.push({ file: f, broken: true }); } }
  const good = read.filter((r) => !r.broken), broken = read.length - good.length, bodies = good.filter((r) => r.body), adding = before && (!models.length || (again && bodies.every((b) => same(before.body, b))));
  if (!adding && !bodies.length) throw new Unfit(good.length ? 'This file has only animations, no character. Open the character first, then add this one. In Mixamo, the character is the file you download With Skin.' : 'Couldn\'t read these files. They may be damaged.');
  const whole = adding ? before.shelf.with(given) : shelf, body = adding ? await openModel(before.body.file, whole) : bodies.find((b) => !b.file.name.includes('@')) ?? bodies[0];
  const rest = good.filter((r) => r !== body && r.animations.some((c) => c.duration > SHORT)), fits = rest.filter((r) => graft(r, body.scene)), others = rest.length - fits.length, names = new Set(fits.map((r) => r.file.name));
  if (adding && rest.length && !fits.length) throw new Unfit('These animations were made for a different skeleton. In Mixamo, upload this character and download them again.');
  const note = [others && `${many(others)} left out: made for a different skeleton.`, broken && `${many(broken)} couldn't be read.`, whole.missing.size && `The model needs ${[...whole.missing].slice(0, 2).join(' and ')} for its colors. Choose ${whole.missing.size > 1 ? 'them' : 'it'} to add.`].filter(Boolean).join(' ');
  return { body, moves: [...(adding ? before.moves.filter((m) => !names.has(m.file.name)) : []), ...fits.map(bare)], shelf: whole, note, adding, added: fits.map((r) => r.file.name) };
}
