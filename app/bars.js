// Small rows of buttons on the field: the ground and where the animal looks.
import { el, icon, ink, pressed } from './controls.js';
import { GROUNDS } from './ground.js';
import { SIDES } from './sprites.js';

export const GROUND_NAMES = [...GROUNDS.map(([n]) => n), 'own', 'clear'];
/** pick(ground name, custom color) */
export function createGrounds(box, color, pick) {
  const own = ink('Your own color', color, (v) => pick('own', v)); own.onclick = () => pick('own', own.value);
  const kind = (n, c, title) => el('button', { type: 'button', value: n, style: c && `--c:${c}`, title, 'aria-label': title, onclick: () => pick(n, own.value) });
  const label = el('label', {}, own, icon('M4 17.2V20h2.800L17 9.800 14.200 7zM19.700 7.100a1 1 0 0 0 0-1.400l-1.400-1.400a1 1 0 0 0-1.400 0L15.600 5.600l2.800 2.800z'));
  box.append(...GROUNDS.map(([n, c]) => kind(n, c, n[0].toUpperCase() + n.slice(1))), kind('clear', null, 'Transparent'), label);
  return { show(name) { pressed(box, name); label.classList.toggle('on', name === 'own'); } };
}
/** face(direction) - turn there, all() - show all eight. */
export function createCompass(box, { face, all }) {
  const arrow = (s) => { const i = icon('M12 4l7 9h-4.500v7h-5v-7H5z'); i.style.rotate = `${180 + s * 45}deg`; return el('button', { type: 'button', value: s, title: `Facing ${SIDES[s]}`, 'aria-label': `Facing ${SIDES[s]}`, onclick: () => face(s) }, i); };
  box.append(...[3, 4, 5, 2, 'all', 6, 1, 0, 7].map((s) => (s === 'all' ? el('button', { type: 'button', class: 'all', value: 'all', title: 'See all eight sides at once', onclick: all }, 'All') : arrow(s))));
  return { show(side, every) { pressed(box, every ? 'all' : side); } };
}
