// The look panel: what is decided first on top (size, camera, frames), then the coat, colors and details. What the model doesn't have is not on the panel.
import { sign } from './icons.js';
import { choice, coats, el, hex, icon, ink, many, rgb, slider } from './controls.js';
import { faces } from './palette.js';
import { SIZES } from './sprites.js';

export const OPTIONS = { size: SIZES, view: ['side', 'three', 'top'], eyes: ['small', 'medium', 'big'], detail: [4, 6, 8, 12] };
const NAMES = { side: 'Side', three: '3/4', top: 'Above', small: 'Small', medium: 'Mid', big: 'Big' }, named = (list, picture) => list.map((v) => [v, NAMES[v] ?? v, picture?.(v)]);
const part = (icon, title, ...rows) => el('section', {}, el('h2', { class: 'titled' }, sign(icon), title), ...rows);

/** pictures - pictures for the camera buttons, swatches - the palette picker. on: { coat, look(field, value), detail, paint(number or 'eye', color), reset, spin, tip } */
export function createLooks(box, pictures, swatches, on) {
  let well = null;                          // which swatch is open: with a ready palette the color comes from its list
  const inks = el('div', { class: 'inks', role: 'group', 'aria-label': 'Colors' }), shelf = el('div', { class: 'well', role: 'group', 'aria-label': 'Palette colors', hidden: '' }), note = el('p', { class: 'soft', id: 'shades' });
  const turner = () => part('own', 'Your model', el('div', { class: 'pair' }, el('button', { type: 'button', id: 'spin', title: 'Turn the model a quarter around', onclick: on.spin }, sign('turn'), 'Turn 90°'), el('button', { type: 'button', id: 'tip', title: 'Stand up a model that lies on its side', onclick: on.tip }, sign('tip'), 'Tip over')), el('p', { class: 'soft' }, 'It should face you when the arrow points down. Fine details read better at size 96.'));
  return {
    fill({ animal, dots, coat, look, detail }) {
      const { eyes = true, head = true } = animal.parts ?? {}, fur = [...(animal.coats.length > 1 ? [coats('Coat', animal.coats.map((c) => [c, dots[c]]), coat, on.coat)] : []), ...(animal.gear.length ? [many(animal.extra ? 'Parts' : 'Gear', animal.gear, look.gear, (v) => on.look('gear', v))] : [])];
      box.replaceChildren(...(animal.own ? [turner()] : []),
        part('sprite', 'Sprite', choice('Size', named(OPTIONS.size), look.size, (v) => on.look('size', v), 'Height of the animal in pixels. The frame around it is a little bigger'), choice('Camera', named(OPTIONS.view, (v) => pictures[v]), look.view, (v) => on.look('view', v), 'Side is for platformers, 3/4 and Above are for top-down games'), choice('Frames', named(OPTIONS.detail), detail, on.detail, 'Frames in a walk or run loop. Longer animations get more')),
        ...(fur.length ? [part(animal.own ? 'own' : 'animal', 'Animal', ...fur)] : []),
        part('colors', 'Colors', swatches.box, slider('Base', { min: 2, max: 10, step: 1, value: look.colors, say: String }, (v) => on.look('colors', v)), inks, shelf, note, many('Draw', [['line', 'Outline', sign('line')], ['shadow', 'Shadow', sign('shadow')], ['dither', 'Dither', sign('dither')]], ['line', 'shadow', 'dither'].filter((k) => look[k]), (list, k) => on.look(k, list.includes(k)))),
        ...(eyes || head ? [part('face', 'Face', ...(eyes ? [choice('Eyes', named(OPTIONS.eyes, sign), look.eyes, (v) => on.look('eyes', v))] : []), ...(head ? [slider('Head', { min: 1, max: 1.6, step: .05, value: look.head, say: (v) => `${Math.round(v * 100)}%` }, (v) => on.look('head', v))] : []))] : []),
      );
    },
    /** The animal's colors: click a swatch and pick your own, any color or, with a ready palette, one of its colors. changed - whether there are custom ones. */
    paints(palette, changed) {
      const { paints, iris } = faces(palette), { only } = palette, one = (key, name, c) => {
        if (!only) return ink(name, hex(c), (v) => on.paint(key, rgb(v)));
        return el('button', { type: 'button', class: 'pot', title: name, 'aria-label': name, 'aria-expanded': well === key, style: `background:${hex(c)}`, onclick: () => { well = well === key ? null : key; this.paints(palette, changed); } });
      };
      if (!only) well = null; inks.replaceChildren(...paints.map((c, i) => one(i, `Color ${i + 1}`, c)), ...(iris ? [one('eye', 'Eye', iris)] : []),
        el('button', { type: 'button', title: 'Reset colors', 'aria-label': 'Reset colors', ...(changed ? {} : { disabled: '' }), onclick: on.reset }, icon('M12 5V2L7 6.5 12 11V8a5 5 0 1 1-5 5H4a8 8 0 1 0 8-8z')));
      if (iris) inks.children[paints.length].classList.add('eye'); if (well !== null && well !== 'eye' && well >= paints.length) well = null; shelf.hidden = well === null; const now = well === 'eye' ? iris : paints[well];
      shelf.replaceChildren(...(well === null ? [] : only.map((c) => el('button', { type: 'button', style: `background:${hex(c)}`, title: hex(c), 'aria-label': hex(c), 'aria-pressed': c.join() === now?.join(), onclick: () => on.paint(well, c) }))));
    },
    /** How many colors the drawing has, with shadows and outline. all - how many are in the ready palette. */
    shades(n, all) { note.textContent = all ? `Uses ${n} of ${all} palette colors` : `${n} colors with shades and outline`; },
  };
}
