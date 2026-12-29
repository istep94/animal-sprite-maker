// Model picker: our animals as portraits, a random one and your own file. Opens from the button with the animal's name.
import { DEVICE, el, icon, TOUCH } from './controls.js';
import { createRoster } from './roster.js';

export const FOLDER = 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', CUBE = 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9';
export const lines = (path) => { const i = icon(path); i.firstChild.setAttribute('class', 'line'); return i; };
/** on: { pick(animal), own() - go back to your own model, file() - choose a file } */
export function createPicker(box, button, { animals, packs, pick, own, file }) {
  const faces = el('div', { id: 'animals' }), mine = el('button', { type: 'button', class: 'frame', id: 'mine', hidden: '', onclick: () => { close(); own(); } }, lines(CUBE), el('span'));
  const zone = el('div', { class: 'zone' }, lines(FOLDER), el('b', {}, TOUCH ? 'Your own model' : 'Drop your 3D model here'), el('button', { type: 'button', class: 'frame', onclick: () => { close(); file(); } }, 'Choose files'), el('p', { class: 'soft' }, `A .glb, .gltf, .fbx, .obj or .vrm file, or a .zip with the model inside. For Mixamo, ${TOUCH ? 'choose' : 'drop'} the character and its animation files together. Your files stay on your ${DEVICE}.`));
  box.append(el('h2', {}, 'Choose an animal'), faces, mine, zone); const roster = createRoster(faces, animals, packs, (id) => { close(); pick(id); });
  function toggle(on) { box.hidden = !on; button.setAttribute('aria-expanded', on); if (on) (box.querySelector('[aria-pressed=true]') ?? box.querySelector('button')).focus({ preventScroll: true }); }
  const close = () => toggle(false); button.onclick = () => toggle(box.hidden);
  document.addEventListener('pointerdown', (e) => { if (!box.hidden && !box.contains(e.target) && !button.contains(e.target)) close(); });
  return { close, get open() { return !box.hidden; }, show(id) { roster.show(id); mine.setAttribute('aria-pressed', id === 'own'); }, title(name) { mine.hidden = false; mine.lastChild.textContent = name; } };
}
