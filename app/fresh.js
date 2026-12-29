// How everything looks before the visitor touches it: the first start, a new animal and the Reset button all take it from here.
import { NONE } from './swatches.js';

export const DETAIL = 8, LOOK = { size: 64, view: 'three', eyes: 'big', colors: 6, line: true, shadow: true, dither: false, palette: NONE };
/** The look that belongs to the animal itself. */
export const born = (a) => ({ coat: a.coats[0], gear: a.worn ?? [], head: a.head, colors: a.colors, paints: {} });
const set = (list) => [...list].sort().join();
/** Whether there is anything to reset. */
export function touched(a, { look, detail }, mine) {
  const own = born(a); return detail !== DETAIL || Object.keys(LOOK).some((k) => look[k] !== LOOK[k]) || ['coat', 'head', 'colors'].some((k) => mine[k] !== own[k]) || set(mine.gear) !== set(own.gear) || Object.values(mine.paints).some((list) => list.length > 0);
}
