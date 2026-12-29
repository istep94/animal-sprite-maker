// The palette picker shows the name and colors in one row, with presets and a custom palette below. The list stays open after selection so you can compare palettes one after another.
import { el, row } from './controls.js';
import { sign } from './icons.js';
import { PALETTES, readColors } from './palettes.js';

export const OWN = 'own', NONE = 'original', PALETTE_NAMES = [NONE, ...Object.keys(PALETTES), OWN], FILES = /\.(hex|gpl|pal|txt)$/i;
const css = (c) => `rgb(${c.join()})`, strip = (colors) => el('span', { class: 'strip', style: `--n:${Math.min(16, Math.max(1, colors.length))}` }, ...colors.map((c) => el('i', { style: `background:${css(c)}` })));
/** Colors of the selected palette. Returns null for the original base colors of the animal or an empty custom palette. */
export const colorsOf = (name, mine) => PALETTES[name]?.colors ?? (name === OWN && mine.length > 1 ? mine : null);

/** on: { pick(name, title), mine(colors) - the user supplied a custom palette }. */
export function createSwatches(on) {      // extra() puts one more button into the row
  let now = NONE, mine = [], own = [], open = false;
  const file = el('input', { type: 'file', accept: '.hex,.gpl,.pal,.txt', hidden: '', id: 'colors-file', onchange: async () => { const [f] = file.files; file.value = ''; if (f) read(await f.text()); } });
  const text = el('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Your colors', placeholder: '#1a1c2c #5d275d #b13e53' }), said = el('p', { class: 'soft' });
  const list = el('div', { class: 'shelf', role: 'group', 'aria-label': 'Palettes' }), form = el('div', { class: 'brew' }, text, el('button', { type: 'button', onclick: () => file.click() }, sign('folder'), 'Open .hex'), said, file);
  const button = el('button', { type: 'button', id: 'palette', title: 'Choose which colors the sprites can use', onclick: () => { open = !open; draw(); if (open) (form.hidden ? list : form).scrollIntoView({ block: 'nearest' }); } }), line = row('Colors', button), box = el('div', { class: 'swatches' }, line, list, form);
  text.oninput = () => read(text.value, true);
  const title = (name) => (name === NONE ? 'Original' : PALETTES[name]?.title ?? 'Your own'), colors = (name) => (name === NONE ? own : colorsOf(name, mine) ?? mine);
  const say = () => { said.textContent = mine.length > 1 ? `${mine.length} colors` : 'Paste two or more color codes, or open a .hex file from Lospec.'; };
  /** Read colors from text entered in the field or loaded from a file. Return the number found. Keep the previous colors if fewer than two were found. */
  function read(from, typed) { const got = readColors(from); if (got.length > 1) { mine = got; if (!typed) { now = OWN; open = true; fill(); } say(); draw(); on.mine(got); } else if (!typed) said.textContent = 'No colors in this file. Try a .hex file from Lospec.'; return got.length; }
  const fill = () => { text.value = mine.map((c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`).join(' '); };
  function draw() {
    const held = list.contains(document.activeElement);
    button.replaceChildren(el('b', {}, title(now)), strip(colors(now)), sign('fold')); button.setAttribute('aria-expanded', open); list.hidden = !open; form.hidden = !open || now !== OWN;
    if (!open) return; list.replaceChildren(...PALETTE_NAMES.map((n) => el('button', { type: 'button', value: n, 'aria-pressed': n === now, onclick: () => { now = n; draw(); on.pick(n, title(n)); if (n === OWN && mine.length < 2) text.focus(); } }, el('b', {}, title(n)), strip(colors(n))))); if (held) list.querySelector('[aria-pressed=true]').focus();
  }
  say();
  return {
    box, read, extra: (b) => line.append(b),
    /** name is the selected palette. given is the custom palette supplied by the user, if any. */
    set(name, given) { now = name; if (given) { mine = given; fill(); say(); } draw(); },
    /** Animal colors for the Original row. */
    original(list) { own = list; draw(); },
  };
}
