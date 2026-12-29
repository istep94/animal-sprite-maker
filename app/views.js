// Camera buttons show the animal itself so you can see how the side and top views differ. The ground and sky match the field.
import { el } from './controls.js';
import { lay } from './ground.js';
import { createStamp, edges, inksOf } from './stamp.js';

const W = 48, H = 34, UNDER = 7;           // image size in sprite pixels and how much ground is visible below the paws
export function createViews(names) {
  const stamp = createStamp(), pictures = Object.fromEntries(names.map((n) => [n, el('canvas', { width: W, height: H, 'aria-hidden': 'true' })]));
  let shots = null, inks = null, land = null;
  function draw() {
    if (!shots || !land) return;
    for (const n of names) {
      const g = pictures[n].getContext('2d'), { frame, w, h, foot, flat } = shots[n], { l, r, t, b } = edges([{ px: frame.px }], w), feet = H - UNDER; lay(g, land.tile(), 0, 0, W, H);
      if (flat && land.sky) { g.fillStyle = land.sky; g.fillRect(0, 0, W, feet - 3); }
      stamp(g, frame, w, h, inks, land.shadow, Math.round((W - l - r) / 2), flat ? feet - h + foot : Math.round((H - t - b) / 2));
    }
  }
  return {
    pictures,
    /** next: { view: { frame, w, h, foot, flat } }, colors - base colors of the animal. */
    show(next, colors) { shots = next; inks = inksOf(colors); draw(); },
    tint(colors) { inks = inksOf(colors); draw(); },
    land(next) { land = next; draw(); },
  };
}
