// Two small windows under the buttons of the top bar: the tip of the very first visit and the card about the visitor's own model.
import { DEVICE, el, TOUCH } from './controls.js';
import { FOLDER, lines } from './picker.js';

const GAP = 8;
/** Keep the box under the button. A press or a key anywhere else closes it. */
function under(button, box) {
  const place = () => { const r = button.getBoundingClientRect(), mid = r.left + r.width / 2, left = Math.max(GAP, Math.min(document.documentElement.clientWidth - box.offsetWidth - GAP, mid - box.offsetWidth / 2)); box.style.left = `${left}px`; box.style.top = `${r.bottom + GAP}px`; box.style.setProperty('--x', `${mid - left}px`); };
  const show = (on) => { box.hidden = !on; if (on) place(); }, away = (e) => { if (!box.hidden && e.key !== 'Tab' && !box.contains(e.target) && !button.contains(e.target)) api.close(); };
  box.hidden = true; document.body.append(box); window.addEventListener('resize', () => { if (!box.hidden) place(); }); document.addEventListener('pointerdown', away); document.addEventListener('keydown', away);
  const api = { open: () => show(true), close: () => show(false), get shown() { return !box.hidden; } }; return api;
}
/** Where to begin. main.js shows it once. */
export function createTip(button) {
  const got = el('button', { type: 'button', onclick: () => tip.close() }, 'Got it'), box = el('div', { id: 'hello', role: 'status' }, el('b', {}, 'Start here: pick an animal'), el('p', {}, `In the list, ${TOUCH ? 'tap' : 'click'} a name to watch it and check the box to put it in the file. Then press Save.`), got), tip = under(button, box);
  button.addEventListener('click', tip.close); return tip;
}
/** What the tool opens and what comes out of it. file() - choose files. */
export function createCard(button, file) {
  const choose = el('button', { type: 'button', class: 'hot', onclick: () => { card.close(); file(); } }, lines(FOLDER), 'Choose files');
  const box = el('div', { id: 'card', role: 'dialog', 'aria-label': 'Your own model' }, el('h2', {}, 'Turn your 3D model into pixel art'), el('p', {}, 'Open a .glb, .gltf, .fbx, .obj or .vrm file, or a .zip with the model inside. For Mixamo, choose the character and its animation files together.'), el('p', {}, 'The model\'s animations appear in the list. If it has none, you can still save it from every side.'), choose, el('p', { class: 'soft' }, `${TOUCH ? 'Your files' : 'You can also drop files anywhere in this window. They'} stay on your ${DEVICE}.`));
  const card = under(button, box), say = () => button.setAttribute('aria-expanded', card.shown); say(); new MutationObserver(say).observe(box, { attributeFilter: ['hidden'] });
  return { close: card.close, toggle() { if (card.shown) card.close(); else { card.open(); choose.focus({ preventScroll: true }); } } };
}
