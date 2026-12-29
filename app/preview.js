// The right half of the save window: the first frames of every animation as they will be in the file, or portraits when all the animals are saved.
import { el } from './controls.js';
import { createThumbs, fitTo } from './thumbs.js';
import { FACES } from './faces/index.js';

const HIGH = 4.5, NAME = 5.5, REST = 2.5;  // in rem: a frame, the column with names and the number of frames that didn't fit
export function createPreview(box) {
  let turn = 0; box.style.setProperty('--face-w', FACES.w); box.style.setProperty('--face-h', FACES.h);
  async function row({ title, note, load }, me) {
    const c = el('canvas'), line = el('div', {}, el('span', {}, title, el('i', {}, note)), c); box.append(line); const { frames, w, h, count, colors, land } = await load(() => me === turn) ?? {}; if (!frames || me !== turn) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), dpr = window.devicePixelRatio || 1, z = fitTo(h, HIGH * rem * dpr), cw = Math.round(w * z), draw = createThumbs({ frames, w, h, colors, land }), n = Math.max(1, Math.min(count, Math.floor((box.clientWidth - (NAME + REST) * rem) * dpr / (cw + 1))));
    c.width = n * (cw + 1) - 1; c.height = Math.round(h * z); c.style.width = `${c.width / dpr}px`; c.style.height = `${c.height / dpr}px`; for (let i = 0; i < n; i++) draw(c.getContext('2d'), i, i * (cw + 1), 0, z); if (count > n) line.append(el('i', {}, `+${count - n}`));
  }
  const portraits = (list) => el('ul', { class: 'flock' }, ...list.map(({ id, title, note }) => el('li', {}, el('span', { class: 'face', style: `background-image:url(faces/${id}.png);--n:${FACES.count}` }), el('b', {}, title), el('i', {}, note))));
  return {
    /** Returns false if something else was shown before the drawing was over. */
    async show({ rows, herd }) { const me = ++turn; box.replaceChildren(...(herd ? [portraits(herd)] : [])); box.scrollTop = 0; for (const r of rows ?? []) { await row(r, me); if (me !== turn) return false; } return me === turn; },
    stop() { turn++; },
  };
}
