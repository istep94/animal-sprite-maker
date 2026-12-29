// The film strip under the field, as in a sprite editor: every frame is visible, click one to stop on it, drag to leaf through. If they almost fit, they get smaller; if there are many, they come in pages with a bar below.
import { createThumbs, fitTo } from './thumbs.js';

const GAP = 6, HOT = '#ffc26e', INK = '#f6efe0', SOFT = '#b8b7a2';
/** onseek(number) - a frame was picked. */
export function createFilm(canvas, onseek) {
  const g = canvas.getContext('2d'); let clip = null, draw = null, k = 0, held = false, place = null;

  function measure() {
    const dpr = window.devicePixelRatio || 1, text = .75 * parseFloat(getComputedStyle(document.documentElement).fontSize), FOOT = text + 5, W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const n = clip.count, gap = Math.round(GAP * dpr), full = fitTo(clip.h, H - FOOT * dpr), all = Math.floor((W + gap) / n - gap) / clip.w, z = all < full && all > full * .5 ? all : full, cw = Math.round(clip.w * z), ch = Math.round(clip.h * z), fit = Math.max(1, Math.floor((W + gap) / (cw + gap)));
    return { dpr, text, FOOT, W, H, n, z, cw, ch, gap, fit, from: Math.max(0, Math.min(Math.floor(k / fit) * fit, n - fit)), y: Math.round((H - FOOT * dpr - ch) / 2) };
  }
  function paint() {
    if (!clip || !canvas.clientWidth) return; const p = place = measure(), { dpr, FOOT } = p; g.clearRect(0, 0, p.W, p.H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(p.text * dpr)}px Manrope, sans-serif`;
    for (let i = p.from; i < Math.min(p.n, p.from + p.fit); i++) {
      const x = (i - p.from) * (p.cw + p.gap), on = i === k; if (!draw(g, i, x, p.y, p.z)) { g.fillStyle = '#ffffff12'; g.fillRect(x, p.y, p.cw, p.ch); }
      if (on) { g.strokeStyle = HOT; g.lineWidth = 2 * dpr; g.strokeRect(x + dpr, p.y + dpr, p.cw - 2 * dpr, p.ch - 2 * dpr); }
      const base = p.y + p.ch + FOOT * dpr * .5, step = clip.marks[i]?.length; g.fillStyle = on ? HOT : SOFT; g.fillText(i + 1, x + p.cw / 2, base); if (step) { g.fillStyle = on ? HOT : INK; g.beginPath(); g.arc(x + p.cw / 2 + p.text * (i > 98 ? 1.4 : 1) * dpr, base, 2 * dpr, 0, 7); g.fill(); }      // a dot: a paw landed here
    }
    if (p.n > p.fit) { g.fillStyle = '#ffffff1f'; g.fillRect(0, p.H - 3 * dpr, p.W, 3 * dpr); g.fillStyle = HOT; g.fillRect(p.W * p.from / p.n, p.H - 3 * dpr, Math.max(8 * dpr, p.W * Math.min(p.fit, p.n - p.from) / p.n), 3 * dpr); }
    canvas.setAttribute('aria-valuemax', p.n); canvas.setAttribute('aria-valuenow', k + 1);
  }
  /** The frame under the mouse: along the whole length on the bar below, on the pictures the one under it. */
  function pick(e, start) {
    if (!place) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * place.dpr, y = (e.clientY - r.top) * place.dpr; if (start) held = place.n > place.fit && y > place.H - 10 * place.dpr ? 'bar' : { from: place.from };
    const i = held === 'bar' ? Math.floor(x / place.W * place.n) : held.from + Math.min(place.fit - 1, Math.floor(x / (place.cw + place.gap))); onseek(Math.max(0, Math.min(place.n - 1, i)));
  }
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pick(e, true); });
  canvas.addEventListener('pointermove', (e) => { if (held) pick(e); });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = false; });
  canvas.addEventListener('wheel', (e) => { if (!clip) return; e.preventDefault(); onseek((k + Math.sign(e.deltaY || e.deltaX) + clip.count) % clip.count); }, { passive: false });
  new ResizeObserver(paint).observe(canvas); document.fonts?.ready.then(paint);

  return {
    /** next: { frames - how many are ready, count - how many there will be, w, h, colors, land, marks - steps by frame }. */
    show(next) { clip = next; draw = createThumbs(next); if (k >= clip.count) k = 0; paint(); },
    /** Only the colors or the ground changed. */
    tint(some) { if (clip) this.show({ ...clip, ...some }); },
    at(i) { if (i !== k) { k = i; paint(); } },
  };
}
