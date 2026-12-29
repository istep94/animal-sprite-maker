// The look panel: what is decided first on top (size, camera, frames), then the coat and colors, and the rare things under More. What the model doesn't have is not on the panel.
import { sign } from './icons.js';
import { choice, coats, el, hex, ink, rgb, slider, switches } from './controls.js';
import { faces } from './palette.js';
import { SIZES } from './sprites.js';

export const OPTIONS = { size: SIZES, view: ['side', 'three', 'top'], eyes: ['small', 'medium', 'big'], detail: [4, 6, 8, 12] };
const NAMES = { side: 'Side', three: '3/4', top: 'Above', small: 'Small', medium: 'Mid', big: 'Big' }, named = (list, picture) => list.map((v) => [v, NAMES[v] ?? v, picture?.(v)]);
const yes = (what) => (v) => `${what} ${v ? 'on' : 'off'}`;
/** A change of the look in a few words: the undo button says what it takes back. */
export const TOLD = { size: (v) => `size ${v}`, view: (v) => `camera ${NAMES[v]}`, detail: (v) => `${v} frames`, eyes: (v) => `${NAMES[v].toLowerCase()} eyes`, colors: (v) => `${v} main colors`, head: (v) => `head ${Math.round(v * 100)}%`, gear: () => 'gear', line: yes('outline'), shadow: yes('shadow'), dither: yes('dither'), coat: (v) => `${v} coat` };
const part = (...rows) => el('section', {}, ...rows), roomy = window.matchMedia('(min-width:1200px) and (min-height:800px)');

/** pictures - pictures for the camera buttons, swatches - the palette picker. on: { coat, look(field, value), detail, paint(number or 'eye', color), reset - only the custom colors, renew - the whole look, more(open) - More was opened or closed, spin, tip } */
export function createLooks(box, pictures, swatches, on) {
  let well = null;                          // which swatch is open: with a ready palette the color comes from its list
  const inks = el('div', { class: 'inks', role: 'group', 'aria-label': 'Colors' }), shelf = el('div', { class: 'well', role: 'group', 'aria-label': 'Palette colors', hidden: '' }), note = el('p', { class: 'soft', id: 'shades' }), one = el('p', { class: 'soft', id: 'one' });
  const wipe = el('button', { type: 'button', class: 'key', title: 'Reset colors', 'aria-label': 'Reset colors', hidden: '', onclick: on.reset }, sign('reset')), whose = el('span'), renew = el('button', { type: 'button', id: 'renew', onclick: on.renew }, sign('reset'), whose); swatches.extra(wipe);
  const inside = el('span', { class: 'soft' }), extra = el('section', { id: 'extra' }), ends = el('div', { class: 'ends' }), more = el('button', { type: 'button', id: 'more', onclick: () => { const open = extra.hidden; unfold(open); on.more(open); if (open) more.scrollIntoView({ block: 'start' }); } }, sign('more'), 'More', inside, sign('fold'));
  const unfold = (open) => { extra.hidden = !open; more.setAttribute('aria-expanded', open); ends.classList.toggle('open', open); }; ends.append(more, extra, renew);
  const turner = () => part(el('h2', {}, 'Your model'), el('div', { class: 'pair' }, el('button', { type: 'button', id: 'spin', title: 'Turn the model a quarter of the way around', onclick: on.spin }, sign('turn'), 'Turn 90°'), el('button', { type: 'button', id: 'tip', title: 'Stand up a model that lies on its side', onclick: on.tip }, sign('tip'), 'Stand up')), el('p', { class: 'soft' }, 'Look at all sides: in the first picture the model should face you. If it doesn\'t, press Turn 90°. For finer details, try size 96.'));
  return {
    fill({ animal, dots, coat, look, detail, more: open }) {
      whose.textContent = `Reset ${animal.own ? 'style' : animal.title.toLowerCase()}`; const { eyes = true, head = true } = animal.parts ?? {}, fur = [...(animal.coats.length > 1 ? [coats('Coat', animal.coats.map((c) => [c, dots[c]]), coat, on.coat)] : []), ...(animal.gear.length ? [switches(animal.extra ? 'Parts' : 'Gear', animal.gear, look.gear, (v) => on.look('gear', v))] : [])];
      extra.replaceChildren(...(eyes ? [choice('Eyes', named(OPTIONS.eyes, sign), look.eyes, (v) => on.look('eyes', v))] : []), ...(head ? [slider('Head', { min: 1, max: 1.6, step: .05, value: look.head, say: (v) => `${Math.round(v * 100)}%` }, (v) => on.look('head', v))] : []),
        slider('Main colors', { min: 2, max: 10, step: 1, value: look.colors, say: String }, (v) => on.look('colors', v)), note, el('div', { class: 'aside' }, switches('Shading', [['dither', 'Dither']], look.dither ? ['dither'] : [], (list) => on.look('dither', list.length > 0)), el('p', { class: 'soft' }, 'checkered shading, like in old games')));
      inside.textContent = [eyes && 'eyes', head && 'head', 'color count'].filter(Boolean).join(', '); unfold(open ?? roomy.matches);
      box.replaceChildren(...(animal.own ? [turner()] : []),
        part(el('h3', {}, 'Size', el('span', { class: 'soft' }, 'pixels tall')), choice('Size', named(OPTIONS.size), look.size, (v) => on.look('size', v), { bare: true, title: 'Height of the animal in pixels' }), one, choice('Camera', named(OPTIONS.view, (v) => pictures[v]), look.view, (v) => on.look('view', v), { bare: true, title: 'Side is for platformers, 3/4 and Above are for top-down games' }), choice('Frames', named(OPTIONS.detail), detail, on.detail, { title: 'Frames in a walk or run loop. Longer animations get more' })),
        part(...fur, swatches.box, inks, shelf, switches('Draw', [['line', 'Outline', sign('line')], ['shadow', 'Shadow', sign('shadow')]], ['line', 'shadow'].filter((k) => look[k]), (list, k) => on.look(k, list.includes(k)))), ends,
      );
    },
    /** The animal's colors: click a swatch and pick your own, any color or, with a ready palette, one of its colors. changed - whether there are custom ones. */
    paints(palette, changed) {
      const { paints, iris } = faces(palette), { only } = palette, pot = (key, name, c) => {
        if (!only) return ink(name, hex(c), (v) => on.paint(key, rgb(v)));
        return el('button', { type: 'button', class: 'pot', title: name, 'aria-label': name, 'aria-expanded': well === key, style: `background:${hex(c)}`, onclick: () => { well = well === key ? null : key; this.paints(palette, changed); } });
      };
      if (!only) well = null; inks.replaceChildren(...paints.map((c, i) => pot(i, `Color ${i + 1}`, c)), ...(iris ? [pot('eye', 'Eye', iris)] : [])); this.painted(changed);
      if (iris) inks.children[paints.length].classList.add('eye'); if (well !== null && well !== 'eye' && well >= paints.length) well = null; shelf.hidden = well === null; const now = well === 'eye' ? iris : paints[well];
      shelf.replaceChildren(...(well === null ? [] : only.map((c) => el('button', { type: 'button', style: `background:${hex(c)}`, title: hex(c), 'aria-label': hex(c), 'aria-pressed': c.join() === now?.join(), onclick: () => on.paint(well, c) }))));
    },
    /** There are custom colors, so there is something to reset. The swatches stay as they are: the browser's color picker may still be open on one of them. */
    painted(on) { wipe.hidden = !on; },
    /** Something in the look differs from the start. */
    changed(on) { renew.disabled = !on; renew.title = on ? 'Bring back the original settings on this panel' : 'Nothing to reset yet'; },
    /** How many colors the drawing has, with shadows and outline. all - how many are in the ready palette. */
    shades(n, all) { note.textContent = all ? `Uses ${n} of the ${all} palette colors` : `${n} colors in all, with shades`; },
    /** The size of one frame in the file. */
    frame(size) { one.textContent = `Frame with margins: ${size}`; },
  };
}
