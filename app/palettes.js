// Ready palettes and a reader for custom ones. The colors were checked against lospec.com on 2026-12-29, the order is the same.
const list = (s) => s.match(/.{6}/g).map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));
export const PALETTES = {
  pico8: { title: 'PICO-8', colors: list('0000001D2B537E2553008751AB52365F574FC2C3C7FFF1E8FF004DFFA300FFEC2700E43629ADFF83769CFF77A8FFCCAA') },
  endesga32: { title: 'Endesga 32', colors: list('be4a2fd77643ead4aae4a672b86f50733e393e2731a22633e43b44f77622feae34fee76163c74d3e8948265c42193c3e124e890099db2ce8f5ffffffc0cbdc8b9bb45a69883a4466262b44181425ff004468386cb55088f6757ae8b796c28569') },
  db16: { title: 'DawnBringer 16', colors: list('140c1c44243430346d4e4a4e854c30346524d04648757161597dced27d2c8595a16daa2cd2aa996dc2cadad45edeeed6') },
  sweetie16: { title: 'Sweetie 16', colors: list('1a1c2c5d275db13e53ef7d57ffcd75a7f07038b76425717929366f3b5dc941a6f673eff7f4f4f494b0c2566c86333c57') },
  gameboy: { title: 'Game Boy', colors: list('08182034685688c070e0f8d0') },
};
export const MOST = 64;                    // a custom palette is never needed bigger, and all of it fits in the list
/** Colors from text: lines of a Lospec .hex, colors separated by commas with or without a hash, .gpl and .pal with "r g b" lines, paint.net with eight digits. Repeats are removed. */
export function readColors(text) {
  const seen = new Set(), out = [], add = (c) => { const k = c.join(); if (!seen.has(k) && out.length < MOST) { seen.add(k); out.push(c); } };
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(;|\/\/)/.test(line)) continue;
    const plain = line.match(/^\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?=\s|$)/); if (plain && plain.slice(1).every((n) => n < 256)) { add(plain.slice(1).map(Number)); continue; }
    for (const [, c] of line.matchAll(/(?<![0-9a-z])#?([0-9a-f]{8}|[0-9a-f]{6}|(?<=#)[0-9a-f]{3})(?![0-9a-z])/gi)) { const six = c.length === 8 ? c.slice(2) : c.length === 3 ? [...c].map((x) => x + x).join('') : c; add(...list(six)); }
  }
  return out;
}
