// The list of animations: click a name to show it, tick it to put it in the file. Next to each, how many frames it has. Groups fold. At the bottom, what will be in the file.
import { el, finder, TOUCH } from './controls.js';
import { grouped } from './groups.js';
import { sign } from './icons.js';

const GROUPS = { scenes: 'Scenes', move: 'Movement', fight: 'Fight', action: 'Actions', voice: 'Moods', calm: 'Calm' };
export const MOVE_GROUPS = Object.keys(GROUPS);
/** folded is a Set of folded groups, changed right here; onfold() - a group was folded or unfolded. onpick(animation), ontick(Set of ticked ones), onadd() - add animations from files, only for the visitor's own model. */
export function createMoves(box, { folded, onfold, onpick, ontick, onadd }) {
  let rows = [], parts = [], order = [], picked = new Set(), text = '', current = null;
  const list = el('div', { class: 'rows' }), said = el('b'), names = el('span'), swap = el('button', { type: 'button', onclick: () => all(swap.value === 'all') }), title = el('h2', { class: 'head' }, 'Animations'), more = el('div', { id: 'files', hidden: '' }, el('button', { type: 'button', class: 'frame', onclick: onadd }, sign('add'), 'Add animations'), el('p', { class: 'soft' }, `${TOUCH ? 'Choose' : 'Choose or drop'} more files made for this model, like single animations from Mixamo`)), empty = el('p', { class: 'soft', hidden: '' }, 'No animations found'), field = finder('Search animations', (t) => { text = t; layout(); });
  const all = (on) => { for (const r of rows) if (r.found || !on) { r.tick.checked = on; if (on) picked.add(r.item.id); else picked.delete(r.item.id); } tell(); };
  const count = () => {
    const on = order.map((id) => rows.find((r) => r.item.id === id)).filter((r) => r && picked.has(r.item.id)), titles = on.map((r) => r.item.title).join(', '), now = rows.find((r) => r.item.id === current)?.item.title; said.textContent = on.length ? `${on.length} in the file` : 'Nothing checked'; names.textContent = titles || (now ? `Saves ${now}, the one you see` : ''); names.title = titles;
    swap.value = on.length ? 'none' : 'all'; swap.textContent = on.length ? 'Clear' : 'Check all'; swap.title = on.length ? 'Uncheck everything' : 'Check every animation in the list';
    for (const p of parts) { const n = on.filter((r) => r.part === p).length; p.said.hidden = !n; p.said.lastChild.textContent = n; }
  };
  const tell = () => { count(); ontick(picked); };
  box.replaceChildren(title, field, el('div', { class: 'heads' }, el('b', {}, 'In file'), el('span', {}, TOUCH ? 'tap ' : 'click ', el('i', {}, 'a name '), 'to watch'), el('b', {}, 'frames')), list, empty, more, el('div', { class: 'tally' }, el('p', {}, said, names), swap));

  /** What is visible: during a search, matches show up in folded groups too. */
  function layout() {
    for (const r of rows) { r.found = `${r.item.title} ${GROUPS[r.part.id]}`.toLowerCase().includes(text); r.line.hidden = !r.found || (!text && folded.has(r.part.id)); }
    for (const p of parts) { const mine = rows.filter((r) => r.part === p), open = Boolean(text) || !folded.has(p.id); p.head.hidden = !mine.some((r) => r.found); p.button.setAttribute('aria-expanded', open); p.button.disabled = Boolean(text); p.button.classList.toggle('on', !open && mine.some((r) => r.item.id === current)); }
    empty.hidden = rows.some((r) => r.found);
  }
  function row(item, part) {
    const tick = el('input', { type: 'checkbox', title: 'Put in the file', 'aria-label': `Put ${item.title} in the file` }), long = el('i'), name = el('button', { type: 'button', value: item.id, title: `Watch ${item.title}`, onclick: () => onpick(item) }, sign('play'), el('span', {}, item.title), long), line = el('div', {}, el('label', {}, tick), name);
    tick.checked = picked.has(item.id); tick.onchange = () => { if (tick.checked) picked.add(item.id); else picked.delete(item.id); tell(); };
    rows.push({ item, part, line, tick, long, name }); return line;
  }
  function section(id, items) {
    const said = el('i', { title: 'How many of this group are in the file' }, sign('check'), el('b')), button = el('button', { type: 'button', class: 'fold', title: 'Show or hide this group', onclick: () => { if (!folded.delete(id)) folded.add(id); layout(); onfold(); } }, sign(id), el('span', {}, GROUPS[id]), said, sign('fold')), part = { id, button, said, head: el('h2', {}, button) };
    parts.push(part); return [part.head, ...items.map((i) => row(i, part))];
  }
  return {
    /** items - the animations and scenes of the animal, marked - what is ticked, frames(animation) - how many frames, own - the visitor's own model. */
    fill(items, marked, frames, own) {
      more.hidden = !own; rows = []; parts = []; order = items.map((i) => i.id); picked = new Set(marked); text = field.querySelector('input').value = ''; const scenes = items.filter((i) => i.steps);
      list.replaceChildren(...(scenes.length ? section('scenes', scenes) : []), ...grouped(items.filter((i) => !i.steps).map((i) => ({ ...i, name: i.id, own }))).flatMap(([g, some]) => section(g, some.map((c) => items.find((i) => i.id === c.id)))));
      layout(); this.count(frames); count();
    },
    /** Other ticks for the same animations. */
    tick(marked) { picked = new Set(marked); for (const r of rows) r.tick.checked = picked.has(r.item.id); count(); },
    count(frames) { for (const r of rows) r.long.textContent = frames(r.item); },
    show(item) { current = item.id; layout(); count(); for (const r of rows) { const on = r.item.id === item.id; r.name.setAttribute('aria-pressed', on); if (on && !r.line.hidden) r.line.scrollIntoView({ block: 'nearest' }); } },
  };
}
