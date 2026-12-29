// Time and pose: one animation in a loop, or a chain of animations with smooth transitions. Does no drawing.
import * as THREE from 'three';

const FADE = .22;   // seconds per transition inside a chain, as in our viewers

/** beats: { Fly: 12 } - how many equal strokes a loop holds. Only the first is taken: eight frames for twelve strokes would show a random flicker. { Fly: [12, .3] } - take the one that starts at .3 s, there the end meets the beginning. { Fly: [12, .3, 2] } - and play it twice as slow: the wings of a bat are too fast for a sprite, the screen can't show them.
    cut: { Swim: [.4, .4] } - the height of the surface that hides what is below, at the start of the animation and at the end: water when it swims, the ground when it digs in. The model goes down by that much, so the surface is always at zero. */
export function createPoser(root, clips, { beats = {}, cut = {} } = {}) {
  const mixer = new THREE.AnimationMixer(root), actions = new Map(clips.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of actions.values()) { a.play(); a.setEffectiveWeight(0); }
  const strokes = (name) => [beats[name] ?? 1].flat(), need = (name) => { const a = actions.get(name); if (!a) throw new Error(`no animation ${name}`); return a; };
  const me = { after: null, cut: false }, ground = root.position.y;      // after - a fix to the pose on top of the animation; cut - whether something is below the surface in this pose
  const show = (parts) => {
    for (const a of actions.values()) a.setEffectiveWeight(0);
    for (const [name, time, weight] of parts) { const a = need(name); const [, from = 0, slow = 1] = strokes(name); a.time = Math.min(from + time / slow, a.getClip().duration - 1e-4); a.setEffectiveWeight(weight); }
    const under = parts.filter(([name]) => cut[name]); me.cut = under.length > 0; if (me.cut || root.position.y !== ground) root.position.y = ground - under.reduce((sum, [name, time, weight]) => { const [a, b] = cut[name]; return sum + weight * (a + (b - a) * Math.min(1, time / long(name))); }, 0);
    mixer.update(0); me.after?.(); root.updateMatrixWorld(true);
  };
  const long = (name) => { const [count, , slow = 1] = strokes(name); return need(name).getClip().duration / count * slow; };

  /** Frames of one animation. A loop is split into equal parts without repeating the first frame at the end, a one-shot goes to its last frame. */
  const single = (name, count, loop) => Array.from({ length: count }, (_, i) => ({ clip: name, parts: [[name, long(name) * i / (loop ? count : Math.max(1, count - 1)), 1]], ms: Math.round(1000 * long(name) / count) }));

  /** A chain: [[animation, how many times], …], with one frame rate for the whole chain. */
  function chain(steps, fps) {
    const line = steps.flatMap(([name, times]) => Array.from({ length: times }, () => name)), frames = [];
    let start = 0;
    line.forEach((name, k) => {
      const before = line[k - 1], d = long(name);
      for (let t = Math.ceil(start * fps) / fps; t < start + d - 1e-6; t += 1 / fps) {
        const at = t - start, w = before && before !== name ? Math.min(1, at / FADE) : 1;
        frames.push({ clip: name, parts: w < 1 ? [[before, long(before), 1 - w], [name, at, w]] : [[name, at, 1]], ms: Math.round(1000 / fps) });
      }
      start += d;
    });
    return frames;
  }
  return Object.assign(me, { show, single, chain, long });
}
