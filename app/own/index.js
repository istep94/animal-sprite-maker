// The visitor's own model: a file turns into the same thing as a line in the list of animals, so the rest of the app doesn't know the difference.
import { createStage } from '../stage.js';
import { FOOT, sideOf, TOE } from '../bones.js';
import { sort } from './sort.js';
import { graft } from './graft.js';
import { Unfit } from './unfit.js';
import { goes, readClips, roles } from './clips.js';
import { createFit } from './fit.js';
export { Unfit };

const SLOW = .08;                          // below this, in heights per second, the animal is standing
/** Feet by bone names: two legs are L and R, four are FL FR HL HR, with the front ones closer to the face. */
function feet(stage) {
  const bones = stage.bones(), pick = (test) => bones.filter((b) => test.test(b.name) && sideOf(b.name) && !test.test(b.parent?.name ?? '')), list = [pick(new RegExp(`${FOOT.source}|${TOE.source}`, 'i')), pick(FOOT)].find((l) => l.length === 2 || l.length === 4) ?? [];      // four-legged animals have a paw in front and toes behind: four together
  if (new Set(list.map((b) => sideOf(b.name))).size < 2) return {}; const two = (side) => list.filter((b) => sideOf(b.name) === side).sort((a, b) => b.matrixWorld.elements[14] - a.matrixWorld.elements[14]), [l, r] = [two(-1), two(1)]; if (l.length !== r.length) return {};
  return l.length === 1 ? { L: l[0].name, R: r[0].name } : { FL: l[0].name, FR: r[0].name, HL: l[1].name, HR: r[1].name };
}

/** files - the model, animations for it, pictures, an archive: everything that was given. before - a model that is already open: new animations go to it. */
export async function readOwn(files, before = null, say = () => {}) {
  const { body, moves, shelf, note, adding, added } = await sort(files, before?.source ?? null, say), { file } = body, fit = createFit(body, adding ? before.way() : undefined);
  const clips = readClips(body.scene, [...body.animations.map((clip) => ({ clip, file: file.name })), ...moves.flatMap((m) => graft(m, body.scene).map((clip) => ({ clip, file: m.file.name })))], fit.tall()), { stand, walk, run } = roles(clips);
  if (adding) for (const c of clips) { const was = before.clips.find((k) => k.name === c.name); if (was && !was.still) c.loop = was.loop; }
  const stage = await createStage({ ...body, scene: fit.scene, animations: clips.map((c) => c.clip) }, { stand }), pose = (name, t) => stage.poser.show([[name, t, 1]]);
  const title = file.name.replace(/\.\w+$/, '').split('@')[0].replace(/[_ -]*t[_ -]?pose$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 24).replace(/^[a-z]/, (l) => l.toUpperCase()) || 'My model';
  function place() { pose(stand, 0); fit.settle(); stage.poser.show([[stand, 0, 1]]); }
  /** The speed of every loop: either the model itself moved forward, or the ground moves under its feet. A run that measured slower than the walk is worked out from the walk. */
  function pace() {
    for (const c of clips) { c.speed = 0; if (!c.loop || c.still) continue; const own = c.gone.length() * fit.scale() / c.long, [x, z, share] = own > SLOW ? [0, own, 1] : fit.ground((t) => pose(c.name, t), c.long), fast = own > SLOW ? own : -z; if (own > SLOW || (Math.abs(z) > SLOW && Math.abs(z) > Math.abs(x) && goes(c.name, share))) c.speed = fast; }
    const [w, r] = [walk, run].map((n) => clips.find((c) => c.name === n)); if (w?.speed > 0 && r && r !== w && r.speed < w.speed) { r.speed = -fit.ground((t) => pose(r.name, t), r.long, true)[1]; if (r.speed < w.speed) r.speed = w.speed * 2.2; }
    place();
  }
  /** Facing forward: the way the model walks. No walk means it stays as in the file, and there is a button for that. */
  function face() {
    const c = clips.find((k) => k.name === (walk ?? run)); if (!c) return; const [x, z] = c.gone.length() * fit.scale() > .1 ? [-c.gone.x, -c.gone.z] : fit.ground((t) => pose(c.name, t), c.long);
    if (Math.hypot(x, z) > SLOW) { fit.spin(Math.round(-Math.atan2(-x, -z) / (Math.PI / 2))); place(); }
  }
  place(); if (!adding || !before.animal.walk) face(); pace();
  for (const c of clips) Object.assign(c, { id: c.name, title: c.name.replace(/[_.]+/g, ' ').replace(/(?<=[a-z])[A-Z]/g, (l) => ` ${l.toLowerCase()}`).trim().replace(/^[a-z]/, (l) => l.toUpperCase()) });
  const set = [...new Set([stand, walk, run].filter(Boolean))], animal = { id: 'own', own: true, title, paws: feet(stage), head: 1, colors: 10, gear: [], coats: ['Original'], chains: [], rest: [], stand, walk: walk ?? run, run: run ?? walk, first: walk ?? run ?? stand, set, calm: clips.filter((c) => /idle|sleep|rest|breath/i.test(c.name)).map((c) => c.name), eye: 'dark', parts: { eyes: stage.has.eyes, head: stage.has.head } };
  return { animal, stage, clips, note, adding, fresh: clips.find((c) => added.includes(c.file))?.name, source: { body, moves, shelf }, way: fit.way, scale: fit.scale(), spin() { fit.spin(1); place(); pace(); }, tip() { fit.tip(); place(); pace(); }, drop: () => { stage.drop(); fit.drop(); shelf.drop(); } };
}
