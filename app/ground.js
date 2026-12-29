// The ground under the animal: five ready ones, a custom color and a transparent checkerboard. Draws a seamless piece of any size.
import { DIM, NIGHT } from './palette.js';
import { snap } from './limit.js';
const KINDS = { grass: ['#7c9862', '#6d8a55', '#8eab70', '#9cc3d9'], sand: ['#d3b27c', '#c29f68', '#e2c593', '#a9cfe0'], snow: ['#dfe8ee', '#c9d6e0', '#f6fafc', '#a8bfd4'], night: ['#2f3a4c', '#273142', '#3c4a60', '#161c2b'], water: ['#5a93ab', '#4d849d', '#7fb4c6', '#b3d8e4'] };
const DUST = { grass: '#c9d3a4', sand: '#f7e6c4', snow: '#ffffff', night: '#7f90ad', water: '#e6f4f8', clear: '#a9aaa7' };
export const GROUNDS = Object.entries(KINDS).map(([name, [base]]) => [name, base]);
export const TILE = 128;
const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), hex = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`, shift = (s, by) => hex(rgb(s).map((c) => c + by));
/** Color of the shadow on the ground: with a ready palette it is its darkest color. */
export const nightOf = (only) => (only ? only.reduce((a, c) => (light(c) < light(a) ? c : a)) : NIGHT);
const light = ([r, g, b]) => .3 * r + .59 * g + .11 * b, isDark = (s) => light(rgb(s)) < 118;

/** kind - name of a ready ground, own or clear; own - the custom color. busy - whether a custom color needs tufts too: in the butterfly chase you can't see the animal run without them. only - a ready palette: the ground and the shadow come from it too, while a custom color stays as picked; body - colors of the animal, so the ground doesn't merge with it. */
export function groundOf(kind, own, { busy, only, body } = {}) {
  const plain = kind === 'own' && !busy, clear = kind === 'clear', tiles = new Map(), ink = (s) => (only ? hex(snap(only, rgb(s))) : s), beside = (s, base, way) => (only ? hex(snap(only, rgb(s), { than: rgb(base), way })) : s);
  const wild = KINDS[kind] ?? [own, shift(own, -14), shift(own, 14), null], base = !KINDS[kind] ? own : only ? hex(snap(only, rgb(wild[0]), { busy: body })) : wild[0], colors = [base, beside(wild[1], base, -1), beside(wild[2], base, 1), wild[3] && ink(wild[3])];
  const under = rgb(base).map((c, i) => c + (NIGHT[i] - c) * DIM / 255), shadow = !only ? [...NIGHT, DIM] : clear ? [...nightOf(only), DIM] : [...snap(only, under, { than: rgb(base), way: -1 }), 255];
  /** Sparse tufts of two pixels, the same on every start. What goes past the edge continues on the other side. */
  function tile(w = TILE, h = TILE) {
    const key = `${w} ${h}`; if (tiles.has(key)) return tiles.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); tiles.set(key, c);
    if (clear) { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5d6d3'; for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w; x += 16) g.fillRect(x, y, 8, 8); return c; }
    g.fillStyle = colors[0]; g.fillRect(0, 0, w, h); if (plain) return c;
    let seed = 7; const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, dot = (x, y, a, b) => { for (const i of [x - w, x, x + w]) for (const j of [y - h, y, y + h]) g.fillRect(i, j, a, b); };
    for (let i = Math.round(w * h * .0055); i > 0; i--) { const x = Math.floor(next() * w), y = Math.floor(next() * h); g.fillStyle = next() < .5 ? colors[1] : colors[2]; dot(x, y, 1, 2); if (next() < .6) dot(x + 2, y + 1, 1, 1); if (next() < .3) dot(x - 1, y + 1, 1, 1); }
    return c;
  }
  return { kind, tile, still: clear || plain, clear, sky: clear ? null : colors[3], dust: beside(DUST[kind] ?? shift(own, 60), base, 1), light: clear ? '#ffffff' : colors[2], shade: clear ? '#b9bab7' : colors[1], shadow, ink, only: only ?? null, dark: !clear && isDark(base) };
}
/** Cover a piece of the canvas: ox, oy - how many pixels the ground has moved. */
export function lay(g, tile, ox, oy, w, h) {
  const mod = (a, n) => ((Math.round(a) % n) + n) % n;
  for (let y = -mod(oy, tile.height); y < h; y += tile.height) for (let x = -mod(ox, tile.width); x < w; x += tile.width) g.drawImage(tile, x, y);
}
