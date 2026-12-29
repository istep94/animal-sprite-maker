// The export dialog: the real sheet on the left, exactly what goes into the file, format and directions on the right. export.js makes the files.
import { choice, el, icon } from './controls.js';
import { sign } from './icons.js';
import { createThumbs, fitTo } from './thumbs.js';
import { FACES } from './faces/index.js';

export const KINDS = { aseprite: ['Aseprite', 'Layers, tags and frame times. Open it and keep drawing.', 'Save .aseprite'], png: ['PNG + JSON', 'A sprite sheet and a frame list for your game engine.', 'Save .zip'], godot: ['Godot 4', 'A scene and SpriteFrames, ready to play. Unzip into your project.', 'Save for Godot'], gif: ['GIF', 'One animation on the background you see. Good for sharing.', 'Save .gif'] };
const HIGH = 72, MOST = 12;
/** flock - how many animals of ours there are. on: { kind(format), sides(how many), herd(all our animals or just this one), plan(format), save(format, { tick, alive }) - returns the file name or null }. */
export function createSaver(box, { kind, sides, flock, on }) {
  let now = kind, plan = null, turn = 0, stop = null;
  const fine = el('div', { class: 'fine-at' }), rows = el('div', { class: 'sheet' }), sum = el('p', { class: 'sum' }), said = el('p', { class: 'said', role: 'status' }), go = el('button', { type: 'button', class: 'hot', id: 'save', onclick: () => run() }), halt = el('button', { type: 'button', class: 'frame', id: 'halt', hidden: '', onclick: () => stop?.() }, 'Stop');
  const cards = el('div', { class: 'kinds', role: 'group', 'aria-label': 'Format' }, ...Object.entries(KINDS).map(([k, [name, text]]) => el('button', { type: 'button', value: k, onclick: () => { now = k; on.kind(k); fill(); } }, sign(k), el('b', {}, name), el('span', {}, text))));
  const many = choice('Directions', [[1, '1'], [4, '4'], [8, '8']], sides, (v) => { on.sides(v); fill(); }), whose = choice('Animals', [[1, 'This one'], [flock, `All ${flock}`]], 1, (v) => { on.herd(v > 1); fill(); });
  box.style.setProperty('--face-w', FACES.w); box.style.setProperty('--face-h', FACES.h);
  box.append(el('div', { class: 'left' }, el('h2', {}, 'Export preview'), sum, rows), el('div', { class: 'right' }, el('h2', {}, 'Export'), cards, whose, many, said, el('div', { class: 'do' }, go, halt), fine), el('button', { type: 'button', class: 'tool shut', 'aria-label': 'Close', onclick: () => box.close() }, icon('M6.400 5L12 10.600 17.600 5 19 6.400 13.400 12 19 17.600 17.600 19 12 13.400 6.400 19 5 17.600 10.600 12 5 6.400z')));
  box.addEventListener('close', () => { turn++; stop?.(); }); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

  /** A sheet row: the name of the animation and its frames as they get ready. */
  async function row({ title, note, load }, me) {
    const c = el('canvas'), line = el('div', {}, el('span', {}, title, el('i', {}, note)), c); rows.append(line); const { frames, w, h, count, colors, land } = await load(() => me === turn) ?? {}; if (!frames || me !== turn) return;
    const dpr = window.devicePixelRatio || 1, z = fitTo(h, HIGH * dpr), cw = Math.round(w * z), draw = createThumbs({ frames, w, h, colors, land }), n = Math.min(count, MOST); c.width = n * (cw + 1); c.height = Math.round(h * z); c.style.width = `${c.width / dpr}px`; c.style.height = `${c.height / dpr}px`;
    for (let i = 0; i < n; i++) draw(c.getContext('2d'), i, i * (cw + 1), 0, z); if (count > n) line.append(el('i', {}, `+${count - n}`));
  }
  /** All our animals: portraits and what is ticked for each. */
  const crowd = (list) => el('ul', { class: 'flock' }, ...list.map(({ id, title, note }) => el('li', {}, el('span', { class: 'face', style: `background-image:url(faces/${id}.png);--n:${FACES.count}` }), el('b', {}, title), el('i', {}, note))));
  async function fill() {
    const me = ++turn; plan = on.plan(now); for (const b of cards.children) b.setAttribute('aria-pressed', b.value === now); many.hidden = now === 'gif'; whose.hidden = plan.alone; go.textContent = plan.herd ? `Save all ${flock}` : KINDS[now][2]; sum.textContent = plan.sum; said.textContent = plan.tip ?? ''; fine.replaceChildren(plan.fine); rows.replaceChildren();
    if (plan.herd) { rows.append(crowd(plan.herd)); return; }
    for (const r of plan.rows) { if (me !== turn) return; await row(r, me); }
    if (me === turn) sum.textContent = `${plan.sum}, ${plan.size()}`;
  }
  async function run() {
    if (stop) return; let alive = true; stop = () => { alive = false; }; go.disabled = true; halt.hidden = false; for (const b of box.querySelectorAll('.kinds button, .seg button')) b.disabled = true;
    try { const name = await on.save(now, { tick: (done, all, title) => { said.textContent = title ? `Drawing ${title.toLowerCase()}, ${Math.floor(done) + 1} of ${all}` : `Drawing frame ${done.toLocaleString('en')} of ${all.toLocaleString('en')}`; box.style.setProperty('--done', done / all); }, alive: () => alive }); said.textContent = name ? `Saved ${name}` : ''; } catch (e) { console.error(e); said.textContent = 'Couldn\'t save the file. Tick fewer animations and try again.'; }
    stop = null; go.disabled = false; halt.hidden = true; box.style.setProperty('--done', 0); for (const b of box.querySelectorAll('.kinds button, .seg button')) b.disabled = false;
  }
  return { open() { if (!box.open) box.showModal(); fill(); }, stop: () => stop?.() };
}
