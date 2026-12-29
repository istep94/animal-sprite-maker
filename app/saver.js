// The save window: what to save, where it goes and which sides, one under another, and next to them what will be in the file. job.js knows the answers and makes the file.
import { DEVICE, el, KEY, TOUCH } from './controls.js';
import { sign } from './icons.js';
import { createPreview } from './preview.js';

/** The name, who it is for, the button, what to do with the saved file and with an archive of all the animals. */
export const KINDS = {
  godot: ['Godot 4', 'ready to play in your project', 'Save for Godot', 'Unzip it into your Godot project and open the .tscn scene.', 'Unzip it into your Godot project. Every animal has its own folder.'],
  aseprite: ['Aseprite', 'to keep drawing, with layers', 'Save for Aseprite', 'Open it in Aseprite and keep drawing.', 'Unzip it. Every animal has its own folder.'],
  png: ['PNG + JSON', 'for any other game engine', 'Save PNG + JSON', 'Unzip it. The .png picture holds the frames, and the .json file says where each one is.', 'Unzip it. Every animal has its own folder.'],
  gif: ['GIF', 'one animation, to share', 'Save GIF', 'Ready to share.', ''],
};
const SIDES = [[1, '1 side', 'as shown'], [4, '4 sides', 'every 90°'], [8, '8 sides', 'all around']];
/** Arrows around a dot: sides are eighths of a turn, 0 looks down. */
const rose = (sides) => { const box = el('span'); box.innerHTML = `<svg viewBox="-12 -12 24 24" class="line" aria-hidden="true">${sides.map((s) => `<path transform="rotate(${90 + s * 45})" d="M4 0h6M8 -2.2l2.2 2.2-2.2 2.2"/>`).join('')}<circle r="1.4" fill="currentColor" stroke="none"/></svg>`; return box.firstChild; };
/** Big buttons with an explanation, one of them is chosen. show([[value, title, explanation, why it is off, picture], …], value) */
function createCards(label, kind, pick) {
  const box = el('div', { class: `cards ${kind}`, role: 'group', 'aria-label': label });
  return { box, show(options, value) {
    const held = box.contains(document.activeElement) && document.activeElement.value;
    box.replaceChildren(...options.map(([v, title, text, off, picture]) => el('button', { type: 'button', value: v, 'aria-pressed': v === value, ...(off && v !== value && { disabled: '', title: off }), onclick: () => pick(v) }, ...(picture ? [picture] : []), el('b', {}, title), el('span', {}, text)))); if (held) box.querySelector(`[value="${held}"]`)?.focus();
  } };
}

/** pick(question, answer): 'what', 'kind' or 'sides'. plan() - what the window shows, size(alive) - the size of one frame, save({ tick, alive }) - returns the file name or null, all from job.js. */
export function createSaver(box, { pick, plan: ask, size, save }) {
  let plan = null, stop = null, saved = false;
  const answer = (question) => (v) => { pick(question, v); fill(); }, what = createCards('What to save', 'whats', answer('what')), kind = createCards('Where you\'ll use it', 'kinds', answer('kind')), sides = createCards('Which way it faces', 'sides', answer('sides'));
  const seen = el('p', { class: 'soft' }), sheet = el('div', { class: 'sheet' }), fine = el('div'), said = el('b', { class: 'said' }), sum = el('span', { class: 'sum' }), preview = createPreview(sheet);
  const go = el('button', { type: 'button', id: 'save', onclick: () => run() }), halt = el('button', { type: 'button', class: 'plain', id: 'halt', onclick: () => stop?.() }, 'Stop'), done = el('button', { type: 'button', class: 'chosen', id: 'done', onclick: () => box.close() }, 'Done');
  const questions = el('div', { class: 'ask' }, el('h2', {}, `Save to your ${DEVICE}`), el('h3', {}, 'What to save'), what.box, el('h3', {}, 'Where you\'ll use it'), kind.box, el('h3', {}, 'Which way it faces'), sides.box);
  box.append(el('div', { class: 'both' }, questions, el('div', { class: 'see' }, el('h2', {}, 'In the file'), seen, sheet, fine)), el('div', { class: 'foot' }, el('p', { role: 'status' }, said, sum), halt, go, done), el('button', { type: 'button', class: 'tool shut', 'aria-label': 'Close', onclick: () => box.close() }, sign('close')));
  box.addEventListener('close', () => { preview.stop(); stop?.(); }); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

  /** The bottom row: before saving, while saving and after. */
  function foot() {
    halt.hidden = !stop; done.hidden = !saved; go.disabled = Boolean(stop); questions.inert = Boolean(stop); go.className = saved ? 'plain' : 'hot'; box.classList.toggle('saved', saved);
    go.replaceChildren(...(saved ? ['Save again'] : [sign('save'), plan.herd ? `Save all ${plan.herd.length}` : KINDS[plan.kind][2]]));
  }
  async function fill() {
    plan = ask(); saved = false; const now = plan; what.show(now.whats, now.what); kind.show(Object.entries(KINDS).map(([k, [title, text]]) => [k, title, text, null, sign(k)]), now.kind); sides.show(SIDES.map(([n, title, text]) => [n, title, text, now.locked, rose(n === 1 ? [now.side] : [0, 1, 2, 3, 4, 5, 6, 7].filter((s) => s % (8 / n) === 0))]), now.sides);
    seen.textContent = now.warn || now.seen; seen.classList.toggle('warn', Boolean(now.warn)); fine.replaceChildren(now.fine); said.textContent = now.file; sum.textContent = now.sum; foot();
    const fresh = () => now === plan && box.open && !stop && !saved, one = await preview.show(now) && now.rows && fresh() && await size(fresh); if (one && fresh()) sum.textContent = now.sum = `${now.sum} of ${one}`;
  }
  async function run() {
    if (stop) return; let alive = true, name = null; saved = false; stop = () => { alive = false; }; said.textContent = plan.file; foot();
    try { name = await save({ tick: (n, all, title) => { sum.textContent = title ? `Drawing ${title.toLowerCase()}, ${Math.floor(n) + 1} of ${all}` : `Drawing frame ${n.toLocaleString('en')} of ${all.toLocaleString('en')}`; go.style.setProperty('--done', n / all); }, alive: () => alive }); sum.textContent = plan.sum; } catch (e) { console.error(e); said.textContent = 'Couldn\'t save the file'; sum.textContent = 'Choose fewer animations or a smaller size and try again.'; }
    stop = null; go.style.setProperty('--done', 0); saved = Boolean(name); foot(); if (!saved) return;
    said.textContent = `Saved ${name}`; sum.textContent = `Look for it in your downloads. ${KINDS[plan.kind][plan.herd ? 4 : 3]}${TOUCH ? '' : ` ${KEY}S saves the same way again.`}`; done.focus();
  }
  return { /** again - save at once, the same way as last time. */ async open(again) { if (!box.open) box.showModal(); if (stop) return; fill(); if (again) await run(); }, stop: () => stop?.() };
}
