// The bar under the field: where the animal looks and what it stands on. It changes only the view, except that a file with one side takes the side on the screen.
import { el, icon, ink, pressed } from './controls.js';
import { GROUNDS } from './ground.js';
import { SIDES } from './sprites.js';

export const GROUND_NAMES = [...GROUNDS.map(([n]) => n), 'own', 'clear'];
/** button opens the box where there is no room for all the swatches at once. pick(ground name, custom color) */
export function createGrounds(box, button, color, pick) {
  const own = ink('Your own color', color, (v) => pick('own', v)); own.onclick = () => pick('own', own.value);
  const open = (on) => { box.classList.toggle('open', on); button.setAttribute('aria-expanded', on); };
  const kind = (n, c, title) => el('button', { type: 'button', value: n, style: c && `--c:${c}`, title, 'aria-label': title, onclick: () => { open(false); pick(n, own.value); } });
  const label = el('label', {}, own, icon('M4 17.2V20h2.800L17 9.800 14.200 7zM19.700 7.100a1 1 0 0 0 0-1.400l-1.400-1.400a1 1 0 0 0-1.400 0L15.600 5.600l2.800 2.800z'));
  box.append(...GROUNDS.map(([n, c]) => kind(n, c, n[0].toUpperCase() + n.slice(1))), kind('clear', null, 'Transparent'), label);
  button.onclick = () => open(!box.classList.contains('open')); document.addEventListener('pointerdown', (e) => { if (!box.parentElement.contains(e.target)) open(false); });
  return { close: () => open(false), show(name) { pressed(box, name); label.classList.toggle('on', name === 'own'); button.firstElementChild.className = name === 'clear' ? 'clear' : ''; button.firstElementChild.style.setProperty('--c', name === 'own' ? own.value : GROUNDS.find(([n]) => n === name)?.[1] ?? 'none'); } };
}
/** turn(-1 or 1) - an eighth to the left or right, all() - show all eight sides or go back to one. */
export function createTurner(box, every, { turn, all }) {
  const [left, , right] = box.children; left.onclick = () => turn(1); right.onclick = () => turn(-1); every.onclick = all;
  return { show(side, on) { box.dataset.side = side; box.setAttribute('aria-label', `Turn, now facing ${SIDES[side]}`); every.setAttribute('aria-pressed', Boolean(on)); } };
}
