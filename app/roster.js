// Animal picker: live portraits, by pack. With many animals, pack headings and a search appear.
import { el, finder, pressed } from './controls.js';
import { FACES } from './faces/index.js';

const CROWD = 9;                           // up to this many animals one pile of portraits is enough
export function createRoster(box, animals, packs, pick) {
  const button = (a) => el('button', { type: 'button', value: a.id, onclick: () => pick(a.id) }, el('span', { class: 'face', style: `background-image:url(faces/${a.id}.png);--n:${FACES.count}` }), el('span', {}, a.title));
  const groups = Object.entries(packs).map(([id, pack]) => [pack, animals.filter((a) => a.pack === id).map(button)]).filter(([, list]) => list.length), crowd = animals.length > CROWD;
  box.style.setProperty('--face-w', FACES.w); box.style.setProperty('--face-h', FACES.h); box.classList.toggle('crowd', crowd);
  const grids = crowd ? groups.map(([pack, list]) => el('section', {}, el('h2', {}, pack.title), el('div', { class: 'faces' }, ...list))) : [el('div', { class: 'faces' }, ...groups.flatMap(([, list]) => list))];
  const find = (text) => { for (const s of grids) { let any = false; for (const b of s.querySelectorAll('button')) { b.hidden = !b.textContent.toLowerCase().includes(text); any ||= !b.hidden; } s.hidden = !any; } };
  box.replaceChildren(...(crowd ? [finder('Find an animal', find)] : []), el('div', { class: 'crowd-in' }, ...grids));
  return { show(id) { pressed(box, id); box.querySelector(`button[value="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
}
