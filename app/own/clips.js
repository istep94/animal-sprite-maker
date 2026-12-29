// Animations of someone else's model: readable names, the animal stays in place, loop or not. fit.js measures speed and direction. (?<!d)run keeps a drunk walk from counting as a run.
import * as THREE from 'three';

const POSE = .1;                          // shorter than this, in seconds, is a pose, not an animation
const LOOPS = /idle|walk|(?<!d)run|jog|trot|gallop|canter|sprint|sneak|crawl|swim|fly|float|hover|loop|dance|breath|strafe|march|sleep|sit$/i, ONCE = /death|die|dead|hit|attack|punch|kick|jump|land|start|stop|end|_in$|_out$|open|close|pickup|throw|shoot|slash|spawn|fall|bark|bite|roar|howl|growl|swipe|pounce|lunge|shake/i;
const GOES = /walk|(?<!d)run|jog|trot|gallop|canter|sprint|sneak|crawl|march|strafe|fwd|forward|push/i, STAYS = /idle|sleep|rest|sit|lie|dance|jig|dig|scratch|play|eat|drink|graze|wave|cheer|laugh|talk|attack|slash|spin|whirl/i, AIR = /swim|fly|float|hover|climb/i;
/** Whether the ground moves in this animation. share - how much of the time the feet went one way: nearly always in a walk, back and forth in a dance. */
export const goes = (name, share) => !AIR.test(name) && (GOES.test(name) ? share > .55 : !STAYS.test(name) && share > .75);
/** The name without what programs add to it: "Armature|Walk_Cycle" becomes Walk_Cycle. In Mixamo all animations share one name, so the file name is used: "Hero@Walking (1).fbx" becomes Walking. */
const tidy = (name) => name.split('|').filter((p) => p && !/^(armature|scene|mixamo\.com|layer\d*|base ?layer|take ?\d+|action|anim(ation)?)$/i.test(p)).pop()?.trim();
const fromFile = (file) => file.replace(/\.\w+$/, '').split('@').pop().replace(/\s*\(\d+\)$/, '').trim();

/** Subtract the horizontal travel of the whole animation from its tracks: in a sprite the animal runs in place. Bones higher up the tree are at rest. Returns the travel itself in model units. */
function anchor(clip, scene) {
  const gone = new THREE.Vector3(); let most = null;
  for (const t of clip.tracks) {
    if (!t.name.endsWith('.position')) continue; const node = scene.getObjectByName(t.name.slice(0, -9)); if (!node) continue;
    let deep = 0, moved = false; for (let o = node.parent; o; o = o.parent) { deep++; if (clip.tracks.some((q) => q !== t && q.name === `${o.name}.position` && drift(q).length() > 1e-4)) moved = true; } if (moved) continue;      // the one that travels is the highest in the tree
    if (!most || deep < most.deep) { const world = drift(t).applyMatrix3(new THREE.Matrix3().setFromMatrix4(node.parent?.matrixWorld ?? new THREE.Matrix4())); if (world.length() > 1e-4) most = { t, node, deep, world }; }
  }
  if (!most) return gone;
  const { t, node, world } = most; gone.set(world.x, 0, world.z);
  const local = gone.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(node.parent.matrixWorld).invert()), size = t.getValueSize(), step = size / 3, last = t.times.at(-1) - t.times[0] || 1;
  t.values = t.values.slice(); t.times.forEach((time, i) => { const k = (time - t.times[0]) / last; for (let s = step === 3 ? 1 : 0; s < (step === 3 ? 2 : 1); s++) for (let c = 0; c < 3; c++) t.values[i * size + s * 3 + c] -= local.getComponent(c) * k; });
  return gone;
}
/** A track with tangents (CUBICSPLINE) keeps three values per key, and the middle one is needed. */
const at = (t, i) => { const n = t.getValueSize(), wide = t.name.endsWith('.quaternion') ? 4 : 3, mid = n > wide ? wide : 0; return Array.from(t.values.subarray(i * n + mid, i * n + mid + wide)); };
const drift = (t) => { const a = at(t, 0), b = at(t, t.times.length - 1); return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };

/** Whether the end meets the start: rotations of the bones and positions of those that move. tall - height of the model in the same units. */
function closes(clip, tall) {
  let worst = 0; const q = new THREE.Quaternion(), p = new THREE.Quaternion();
  for (const t of clip.tracks) {
    if (t.times.length < 2) continue; const a = at(t, 0), b = at(t, t.times.length - 1);
    if (t.name.endsWith('.quaternion')) worst = Math.max(worst, q.fromArray(a).normalize().angleTo(p.fromArray(b).normalize()) / .3); else if (t.name.endsWith('.position')) worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / (tall * .06));
  }
  return worst < 1;
}
/** given - [{ clip, file }], file - which file the animation came from. Returns [{ name, clip, long, loop, gone }]. No animations, or just a pose a couple of frames long: a still stance, which can be drawn from every direction too. */
export function readClips(scene, given, tall) {
  scene.updateMatrixWorld(true); const seen = new Map(), full = given.filter(({ clip }) => clip.tracks.length), list = full.filter(({ clip }) => clip.duration > POSE);
  if (!list.length) return [{ name: 'Still', clip: new THREE.AnimationClip('Still', 1, full[0]?.clip.tracks ?? []), long: 1, loop: true, still: true, gone: new THREE.Vector3() }];
  return list.map(({ clip: c, file }, i) => {
    const plain = tidy(c.name) || (file && fromFile(file)) || `Movement ${i + 1}`, n = (seen.get(plain) ?? 0) + 1; seen.set(plain, n); const clip = c.clone(), gone = anchor(clip, scene); clip.name = n > 1 ? `${plain} ${n}` : plain; clip.resetDuration();
    return { name: clip.name, file, clip, long: clip.duration, gone, loop: ONCE.test(plain) ? false : closes(clip, tall) || (LOOPS.test(plain) && clip.duration > .3) };
  });
}
/** Which animations are the stance, the walk and the run, by name. */
export function roles(list) {
  const by = (yes, no) => list.find((c) => yes.test(c.name) && !no?.test(c.name))?.name, back = /back|start|stop|turn|left|right|aim|shoot|hold|carry|attack|jump|crouch|injured/i;
  return { stand: by(/idle|breath/i, /attack|combat|jump|swim|crouch|sit|lie|climb/i) ?? by(/idle|stand|survey|rest/i) ?? by(/walk/i, back) ?? list[0].name, walk: by(/walk/i, back) ?? by(/walk/i), run: by(/(?<!d)run|gallop|jog|sprint/i, back) ?? by(/trot|(?<!d)run/i) };
}
