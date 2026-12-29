// The list of animations: click a name to show it, tick it to put it in the file. Next to each, how many frames it has. Groups fold.
import { el, finder } from './controls.js';
import { grouped } from './groups.js';
import { sign } from './icons.js';

const GROUPS = { scenes: 'Scenes', move: 'Movement', fight: 'Fight', action: 'Actions', voice: 'Moods', calm: 'Calm' };
export const MOVE_GROUPS = Object.keys(GROUPS);
/** folded is a Set of folded groups, changed right here; onfold() - a group was folded or unfolded. onpick(animation), ontick(Set of ticked ones), onadd() - add animations from files, only for the visitor's own model. */
export function createMoves(box, { folded, onfold, onpick, ontick, onadd }) {
  let rows = [], parts = [], picked = new Set(), text = '', current = null;
  const list = el('div', { class: 'rows' }), said = el('b'), title = el('h2', { class: 'head' }, 'Animations'), more = el('div', { id: 'more', hidden: '' }, el('button', { type: 'button', class: 'frame', onclick: onadd }, sign('add'), 'Add animations'), el('p', { class: 'soft' }, 'Drop more files made for this model, like single animations from Mixamo')), empty = el('p', { class: 'soft', hidden: '' }, 'No animations found'), field = finder('Search animations', (t) => { text = t; layout(); });
  const all = (on) => { for (const r of rows) if (r.found) { r.tick.checked = on; if (on) picked.add(r.item.id); else picked.delete(r.item.id); } tell(); };
  const count = () => { said.textContent = picked.size; for (const p of parts) { const mine = rows.filter((r) => r.part === p), n = mine.filter((r) => picked.has(r.item.id)).length; p.said.textContent = n ? `${n}/${mine.length}` : mine.length; p.said.classList.toggle('some', n > 0); } };
  const tell = () => { count(); ontick(picked); };
  box.replaceChildren(title, field, el('div', { class: 'ticks' }, el('span', {}, 'In file: ', said), el('button', { type: 'button', value: 'all', title: 'Tick every animation in the list', onclick: () => all(true) }, sign('all'), 'All'), el('button', { type: 'button', value: 'none', title: 'Untick every animation in the list', onclick: () => all(false) }, sign('none'), 'None')), list, empty, more);

  /** What is visible: during a search, matches show up in folded groups too. */
  function layout() {
    for (const r of rows) { r.found = `${r.item.title} ${GROUPS[r.part.id]}`.toLowerCase().includes(text); r.line.hidden = !r.found || (!text && folded.has(r.part.id)); }
    for (const p of parts) { const mine = rows.filter((r) => r.part === p), open = Boolean(text) || !folded.has(p.id); p.head.hidden = !mine.some((r) => r.found); p.button.setAttribute('aria-expanded', open); p.button.disabled = Boolean(text); p.button.classList.toggle('on', !open && mine.some((r) => r.item.id === current)); }
    empty.hidden = rows.some((r) => r.found);
  }
  function row(item, part) {
    const tick = el('input', { type: 'checkbox', title: 'Include in the file', 'aria-label': `Include ${item.title} in the file` }), long = el('i'), name = el('button', { type: 'button', value: item.id, title: 'Play', onclick: () => onpick(item) }, el('span', {}, item.title), long), line = el('div', {}, el('label', {}, tick), name);
    tick.checked = picked.has(item.id); tick.onchange = () => { if (tick.checked) picked.add(item.id); else picked.delete(item.id); tell(); };
    rows.push({ item, part, line, tick, long, name }); return line;
  }
  function section(id, items) {
    const said = el('i'), button = el('button', { type: 'button', class: 'fold', title: 'Show or hide this group', onclick: () => { if (!folded.delete(id)) folded.add(id); layout(); onfold(); } }, sign(id), el('span', {}, GROUPS[id]), said, sign('fold')), part = { id, button, said, head: el('h2', {}, button) };
    parts.push(part); return [part.head, ...items.map((i) => row(i, part))];
  }
  return {
    /** items - the animations and scenes of the animal, marked - what is ticked, frames(animation) - how many frames, own - the visitor's own model. */
    fill(items, marked, frames, own) {
      more.hidden = !own; rows = []; parts = []; picked = new Set(marked); text = field.querySelector('input').value = ''; const scenes = items.filter((i) => i.steps);
      list.replaceChildren(...(scenes.length ? section('scenes', scenes) : []), ...grouped(items.filter((i) => !i.steps).map((i) => ({ ...i, name: i.id, own }))).flatMap(([g, some]) => section(g, some.map((c) => items.find((i) => i.id === c.id)))));
      layout(); this.count(frames); count();
    },
    count(frames) { for (const r of rows) r.long.textContent = frames(r.item); },
    show(item) { current = item.id; layout(); for (const r of rows) { const on = r.item.id === item.id; r.name.setAttribute('aria-pressed', on); if (on && !r.line.hidden && getComputedStyle(list).overflowY === 'auto') r.line.scrollIntoView({ block: 'nearest' }); } },      // on a phone the list doesn't scroll by itself: the whole page would jump and hide the title
  };
}
