// Moves an animation from a separate file onto the model's skeleton. Mixamo gives the character and the animations separately, and their bone names can carry different numbers: mixamorig:Hips, mixamorig11:Hips.
import * as THREE from 'three';

const plain = (name) => name.replace(/^(mixamorig|smartrig)\d*[:_]?/i, '').toLowerCase(), v = new THREE.Vector3(), p = new THREE.Vector3(), s = new THREE.Vector3();
const SAME = .6, BENT = Math.cos(.5);      // how many bones have to match for the skeleton to count as the same; how far their axes may differ
const target = (t) => { const i = t.name.lastIndexOf('.'); return [t.name.slice(0, i), t.name.slice(i)]; };
const all = (scene) => { const list = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.name) list.push(o); }); return list; };

/** Which bone of the animation is which in the model. null - the skeleton is a different one. */
function match(from, scene) {
  const own = all(scene), exact = new Map(own.map((o) => [o.name, o])), loose = new Map(own.map((o) => [plain(o.name), o])), pairs = new Map(); for (const o of all(from.scene)) { const to = exact.get(o.name) ?? loose.get(plain(o.name)); if (to) pairs.set(o.name, [o, to]); }
  const moved = new Set(from.animations.flatMap((c) => c.tracks.map((t) => target(t)[0]))); if (!moved.size || [...moved].filter((n) => pairs.has(n)).length < moved.size * SAME) return null;
  const ratios = [], world = (o) => v.copy(o.position).applyMatrix3(new THREE.Matrix3().setFromMatrix4(o.parent.matrixWorld)).length(); let bent = 0;
  for (const [a, b] of pairs.values()) { if (!a.isBone || !b.isBone || !a.parent?.isBone || !b.parent?.isBone || plain(a.parent.name) !== plain(b.parent.name)) continue; const la = a.position.length(), lb = b.position.length(); if (!la || !lb) continue; if (a.position.dot(b.position) / la / lb < BENT) bent++; ratios.push(world(b) / world(a)); }
  if (ratios.length && bent > ratios.length * .35) return null; ratios.sort((x, y) => x - y); return { pairs, size: ratios[Math.floor(ratios.length / 2)] ?? 1 };
}
/** Animations of the file from for the skeleton of the model scene; null - a different skeleton. The model moves its bones its own way, so from other proportions only the rotations and the travel of the hips are taken. */
export function graft(from, scene) {
  const found = match(from, scene); if (!found) return null; const { pairs, size } = found, even = Math.abs(size - 1) < .02, depth = (o) => { let n = 0; for (let q = o.parent; q; q = q.parent) n++; return n; };
  return from.animations.map((clip) => {
    const tracks = clip.tracks.filter((t) => pairs.has(target(t)[0])).map((t) => { const [name, what] = target(t), c = t.clone(); c.name = pairs.get(name)[1].name + what; return { c, what, a: pairs.get(name)[0], b: pairs.get(name)[1] }; }), top = Math.min(...tracks.filter((t) => t.what === '.position').map((t) => depth(t.a)));
    const kept = tracks.filter(({ c, what, a, b }) => {
      const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ma = a.parent?.matrixWorld ?? new THREE.Matrix4(), mb = b.parent?.matrixWorld ?? new THREE.Matrix4(); ma.decompose(p, qa, s); mb.decompose(p, qb, s); const outer = !pairs.has(a.parent?.name), turn = qb.clone().invert().multiply(qa), twisted = outer && Math.abs(turn.w) < .9999;
      if (what === '.quaternion' && twisted) { c.values = c.values.slice(); const q = new THREE.Quaternion(); for (let i = 0; i < c.values.length; i += 4) q.fromArray(c.values, i).premultiply(turn).toArray(c.values, i); }
      if (what === '.scale') return even; if (what !== '.position' || (even && !twisted)) return true; if (depth(a) !== top) return false;
      const back = mb.clone().invert(); c.values = c.values.slice(); for (let i = 0; i < c.values.length; i += 3) v.fromArray(c.values, i).applyMatrix4(ma).multiplyScalar(size).applyMatrix4(back).toArray(c.values, i); return true;
    });
    return new THREE.AnimationClip(clip.name, clip.duration, kept.map((t) => t.c));
  });
}
