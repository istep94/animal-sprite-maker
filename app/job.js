// What goes into the file: which animations, sides and colors, what the file is called and how it is made. The save window only asks the questions and shows the answers.
import { ANIMALS, PACKS } from './animals.js';
import { el } from './controls.js';
import { fileName, gather, gatherAll, give } from './export.js';
import { gif } from './files/gif.js';
import { groundOf } from './ground.js';
import { spaced } from './groups.js';
import { createSprites, SIDES } from './sprites.js';

const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7], FOUR = [0, 2, 4, 6], many = (n, what) => `${n.toLocaleString('en')} ${what}${n === 1 ? '' : 's'}`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'model';
/** The first few names, the rest as a number. */
const some = (names) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(', '));

/** now() - how things are: { state, animal, mine, items, item, picked, sprites, steps, library, palette, land }. The rest is what main.js can do: fetched(animal), ownOf(animal, animations), inked(sprites, own settings), frames(animation), goes(frames, side) - how far each frame moves. */
export function createJob(now, { fetched, ownOf, inked, frames, goes }) {
  const single = () => now().state.kind === 'gif', herded = () => { const { state, animal } = now(); return state.what === 'herd' && !single() && !animal.own; };
  const chosen = (what = now().state.what) => { const { items, item, picked } = now(), list = single() || what === 'shown' ? [] : what === 'all' ? items : items.filter((i) => picked.has(i.id)); return list.length ? list : [item]; };
  /** One side is the one on the screen. */
  const sides = () => { const { state } = now(); return single() || state.sides === 1 ? [state.side] : state.sides === 4 ? FOUR : EIGHT; };
  const name = (a = now().animal, m = now().mine) => { const { size } = now().state.look; return a.own ? `${slug(a.title)}_${size}` : `${a.id}_${m.coat.toLowerCase()}_${size}`; }, flockName = () => `animals_${now().state.look.size}`;
  const file = () => { const { state, item } = now(); return single() ? `${name()}_${item.id}_${SIDES[state.side]}.gif` : fileName(state.kind, herded() ? flockName() : name(), herded()); };

  /** The first question: how much to save. */
  function whats() {
    const { animal, items, item, picked } = now(), one = single() && 'The GIF holds one animation. Choose another format for more', names = items.filter((i) => picked.has(i.id)).map((i) => i.title);
    return [['shown', `Only ${item.title}`, 'the one you see'], ['picked', `${names.length} checked`, names.length ? some(names) : 'check some in the list first', one || (!names.length && 'Nothing is checked in the list')],
      ...(items.length > 1 ? [['all', `All ${items.length} animations`, `of this ${animal.own ? 'model' : animal.title.toLowerCase()}`, one]] : []), ...(animal.own || ANIMALS.length < 2 ? [] : [['herd', `All ${ANIMALS.length} animals`, 'a folder for each', one]])];
  }
  function fine() {
    if (now().animal.own) return el('p', { class: 'fine' }, 'These frames come from your own model. Use them the way its license allows.'); const packs = Object.values(PACKS);
    return el('details', { class: 'fine' }, el('summary', {}, 'Free for any game, paid ones too. No credit needed. Please don\'t resell the frames. ', el('u', {}, 'License and AI note')), el('p', {}, 'Please don\'t give the frames away as assets either. The animals come from my 3D packs ', ...packs.flatMap((k, i) => [i ? i === packs.length - 1 ? ' and ' : ', ' : '', el('a', { href: k.url, target: '_blank', rel: 'noopener' }, k.title)]), '. AI helped with sketches, scripts and text.'));
  }
  const ticked = (a) => { const { picked: list, item: shown } = now().state.own[a.id] ?? {}; return !Array.isArray(list) ? a.set : list.length ? list : [shown]; };
  const portraits = () => ANIMALS.map((a) => { const list = ticked(a); return { id: a.id, title: a.title, note: list.length > 3 ? `${list.length} animations` : list.map(spaced).join(', ') }; });

  /** What the window shows. rows - a sheet row per animation: load(alive) draws it. */
  function plan() {
    const { state, items, item, picked, sprites, library, palette, land } = now(), all = sides(), told = many(all.length, 'side'), what = single() || (state.what === 'picked' && !picked.size) ? 'shown' : state.what, base = { kind: state.kind, what, whats: whats(), sides: all.length, side: state.side, locked: single() && 'The GIF shows one side. Choose another format for more', file: file(), fine: fine() };
    if (herded()) return { ...base, herd: portraits(), seen: 'Every animal keeps its own coat, colors and checked animations', sum: `${ANIMALS.length} animals, ${told}` };
    const list = chosen(), n = list.reduce((a, i) => a + frames(i), 0) * all.length, seen = all.includes(state.side) ? state.side : state.side - 1, ground = single() ? land : groundOf('clear', '#ffffff', { only: palette.only });
    return { ...base, seen: single() ? 'With the background you see' : all.length > 1 ? `Transparent background. The preview shows 1 side, the file has all ${all.length}` : 'Transparent background. Only the side on the screen is saved', warn: what === 'picked' && !picked.has(item.id) && `${item.title} is on the screen but not in this file. To add it, check its box in the list.`, sum: `${many(list.length, 'animation')}, ${told}, ${many(n, 'frame')}`,
      rows: list.map((i) => ({ title: i.title, note: `${frames(i)} frame${frames(i) === 1 ? '' : 's'}${all.length > 1 ? ` x ${all.length}` : ''}`, async load(alive) { const r = library.reel(i), drawn = await library.view(r, seen, { alive }); return drawn && { frames: drawn, count: r.list.length, w: r.size.w, h: r.size.h, colors: palette.colors, land: ground }; } })) };
  }

  /** The size of one frame in words, null if it was stopped halfway. what - as in the first question. */
  async function size(alive, what) { const { state, sprites } = now(), box = await sprites.common(chosen(what).map((i) => ({ id: i.id, list: sprites.frames(i, state.detail) })), single() ? EIGHT : sides(), alive); return box && `${box.w} x ${box.h} px`; }

  async function saveGif({ tick, alive }) {
    const { state, item, library, palette, land } = now(), r = library.reel(item), drawn = await library.view(r, state.side, { alive }), title = file(); if (!drawn) return null;
    const blob = await gif({ ...r.size, frames: drawn, ms: r.list.map((f) => f.ms), go: goes(r.list, state.side), flat: state.look.view === 'side', loop: item.loop, colors: palette.colors }, land, (n, all) => { tick(n, all); return alive(); }); if (!blob) return null;
    give(blob, title); return title;
  }
  /** The same file for any of our animals: its own coat, gear, colors and ticks, the shared size, camera and palette. */
  async function sheetOf(a) {
    const { animal, mine, state } = now(), got = await fetched(a), m = a === animal ? mine : ownOf(a, got.items), drawn = createSprites(got.stage, a); await got.stage.coat(m.coat); const p = inked(drawn, m), list = got.items.filter((i) => m.picked.includes(i.id));
    return { sprites: drawn, steps: got.steps, items: list.length ? list : [got.items.find((i) => i.id === m.item)], detail: state.detail, sides: sides(), colors: p.colors, only: p.only, title: a.title, extra: a.extra, geared: m.gear.length > 0, name: name(a, m) };
  }
  /** tick(done, all, animal), alive() - false when it was stopped. Returns the file name, or null if it was stopped halfway. */
  function save(watch) {
    const { state, animal, mine, sprites, steps, palette } = now(), { kind } = state; if (single()) return saveGif(watch);
    if (herded()) return gatherAll({ kind, name: flockName(), list: ANIMALS.map((a) => ({ id: a.id, title: a.title, job: () => sheetOf(a) })), ...watch });
    return gather({ kind, sprites, steps, items: chosen(), detail: state.detail, sides: sides(), colors: palette.colors, only: palette.only, title: animal.title, extra: animal.extra, geared: mine.gear.length > 0, name: name(), ...watch });
  }
  return { plan, save, size };
}
