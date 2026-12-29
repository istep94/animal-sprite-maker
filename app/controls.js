// Buttons, sliders and fields of the panels. They decide nothing themselves: they show a value and report what was picked.

/** How this visitor works: with a finger or a mouse, on what, and with which key for shortcuts. */
export const TOUCH = window.matchMedia('(pointer: coarse)').matches, DEVICE = TOUCH ? 'device' : 'computer', KEY = /Mac|iP(ad|hone)/.test(navigator.platform) ? '⌘' : 'Ctrl ';
export function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v !== undefined && v !== null) e.setAttribute(k, v); e.append(...kids); return e; }
export const row = (label, ...kids) => el('div', { class: 'row' }, el('span', { class: 'name' }, label), ...kids);
export const icon = (path) => { const s = el('span', { class: 'icon' }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`; return s.firstChild; };
/** One button of the row is pressed. */
export const pressed = (box, value) => { for (const b of box.querySelectorAll('button[value]')) b.setAttribute('aria-pressed', b.value === String(value)); };

/** One of several. options: [[value, label, picture or nothing], …] The label is left out when the title of the row says it already. */
export function choice(label, options, value, pick, { title, bare } = {}) {
  const box = el('div', { class: 'seg', role: 'group', 'aria-label': label, ...(title && { title }) });
  for (const [v, text, picture] of options) box.append(el('button', { type: 'button', value: String(v), onclick: () => { pressed(box, v); pick(v); } }, ...[picture].flat().filter(Boolean), text));
  pressed(box, value); return bare ? box : row(label, box);
}
/** Check boxes: several at once or none. options: [[value, label, picture or nothing], …], pick(all that are on, the one pressed) */
export function switches(label, options, value, pick) {
  const on = new Set(value);
  return el('div', { class: 'switches', role: 'group', 'aria-label': label }, ...options.map(([v, text, picture]) => { const tick = el('input', { type: 'checkbox', value: v }); tick.checked = on.has(v); tick.onchange = () => { if (tick.checked) on.add(v); else on.delete(v); pick([...on], v); }; return el('label', {}, tick, el('span', {}, text), ...(picture ? [picture] : [])); }));
}
/** Coats as two-color dots, the chosen one is named next to them. options: [[name, [color, color]], …] */
export function coats(label, options, value, pick) {
  const box = el('div', { class: 'coats', role: 'group', 'aria-label': label }), said = el('output', {}, value);
  for (const [name, [a, b]] of options) box.append(el('button', { type: 'button', value: name, title: name, 'aria-label': name, style: `--a:#${a};--b:#${b}`, onclick: () => { pressed(box, name); said.textContent = name; pick(name); } }));
  pressed(box, value); return row(label, el('div', { class: 'dressed' }, box, said));
}
/** Fill the slider up to its position. */
export const fillTo = (input) => input.style.setProperty('--v', (input.value - input.min) / Math.max(1e-6, input.max - input.min));
export function slider(label, { min, max, step, value, say }, pick) {
  const out = el('output', {}, say(value)), input = el('input', { type: 'range', min, max, step, 'aria-label': label });
  input.value = value; fillTo(input); input.oninput = () => { out.textContent = say(+input.value); fillTo(input); }; input.onchange = () => pick(+input.value);
  return row(label, input, out);
}
export const hex = (c) => `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`, rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
/** A swatch for a custom color. */
export function ink(label, color, pick) { const input = el('input', { type: 'color', value: color, title: label, 'aria-label': label }); input.oninput = () => pick(input.value); return input; }
/** A search field: calls find with the typed text in lower case. */
export function finder(label, find) { const input = el('input', { type: 'search', placeholder: label, 'aria-label': label, autocomplete: 'off', spellcheck: 'false' }); input.oninput = () => find(input.value.trim().toLowerCase()); return el('label', { class: 'find' }, icon('M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z'), input); }
