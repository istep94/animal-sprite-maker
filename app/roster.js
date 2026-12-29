// Animal picker: live portraits, by pack. With many animals, pack headings, a search and buttons to jump to a pack appear.
import { el, finder, pressed } from './controls.js';
import { FACES } from './faces/index.js';

const CROWD = 9;                           // up to this many animals one pile of portraits is enough
export function createRoster(box, animals, packs, pick) {
  const button = (a) => el('button', { type: 'button', value: a.id, onclick: () => pick(a.id) }, el('span', { class: 'face', style: `background-image:url(faces/${a.id}.png);--n:${FACES.count}` }), el('span', {}, a.title));
  const groups = Object.entries(packs).map(([id, pack]) => [pack, animals.filter((a) => a.pack === id).map(button)]).filter(([, list]) => list.length), crowd = animals.length > CROWD;
  box.style.setProperty('--face-w', FACES.w); box.style.setProperty('--face-h', FACES.h); box.classList.toggle('crowd', crowd);
  const grids = crowd ? groups.map(([pack, list]) => el('section', {}, el('h2', {}, pack.title), el('div', { class: 'faces' }, ...list))) : [el('div', { class: 'faces' }, ...groups.flatMap(([, list]) => list))];
  const find = (text) => { for (const s of grids) { let any = false; for (const b of s.querySelectorAll('button')) { b.hidden = !b.textContent.toLowerCase().includes(text); any ||= !b.hidden; } s.hidden = !any; } };
  const inside = el('div', { class: 'crowd-in' }, ...grids), search = finder('Find an animal', find);
  /** Buttons that jump to a pack: in the window on itch the last one starts below the fold. */
  const jumps = groups.map(([pack, list], i) => el('button', { type: 'button', title: `Go to the ${pack.title} animals`, onclick: () => { search.lastChild.value = ''; find(''); inside.scrollTop = grids[i].offsetTop - inside.offsetTop; } }, pack.title, el('i', {}, String(list.length))));
  box.replaceChildren(...(crowd ? [el('div', { class: 'look-up' }, search, el('div', { class: 'packs' }, ...jumps))] : []), inside);
  return { show(id) { pressed(box, id); box.querySelector(`button[value="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
}
