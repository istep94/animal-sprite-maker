// What stands on the ground in the butterfly chase: bushes, stones, flowers, cacti, firs and lilies in pixels. The place of each comes from its ground cell, so the world has no edge and is always the same.
const SHAPES = {
  bush: ['....oooo......', '..oollllooo...', '.ollllmlllmo..', 'ollmllllmlmmo.', 'olllmllmlmmmdo', 'ommlmmmmmmmddo', 'odmmmmdmmmdddo', '.oddmdddddddo.', '..oooooooooo..'],
  stone: ['...oooo...', '.oollllOo.', 'olllmmmmdo', 'ommmmmmddo', 'odmmddddo.', '.oooooooo.'],
  flower: ['.ff..', 'fwff.', '.ff..', '..m..', '.mm..', '..m..'],
  cactus: ['...ooo...', '..olmdo..', '.oolmdo..', 'ololmdo.o', 'omolmdool', 'omolmdoom', 'ommlmdoom', '.oolmdmmo', '..olmdoo.', '..olmdo..', '..olmdo..', '..odddo..'],
  lily: ['..oooo..', '.ollfwo.', 'ollmmffo', '.ommmmo.', '..oooo..'],
  reed: ['.b....', '.b..b.', '.b..b.', '.m..b.', '.m.lm.', 'l.mlm.', '.lmlm.', '.lmmm.', '..mm..'],
  fir: ['.....o.....', '....owo....', '....olo....', '...owmmo...', '...olmdo...', '..owlmmdo..', '.oolmmddoo.', '...olmmdo..', '..owlmmmdo.', '.owlmmmmddo', 'ooommmdddoo', '...ooooo...', '....obo....', '....obo....'],
};
const GREEN = { o: '#26351f', d: '#3f5a33', m: '#54753f', l: '#74984f', f: '#f0a23c', w: '#fff6ea', b: '#5b3d28' }, GREY = { o: '#33363b', d: '#5d626b', m: '#7f858f', l: '#a9aeb6' }, SAND = { o: '#5b3f26', d: '#8a6239', m: '#a97d4c', l: '#cfa46b' }, COLD = { ...GREEN, d: '#2f5148', m: '#41695b', l: '#6b9484', w: '#f6fafc' }, DUSK = { o: '#10141f', d: '#1c2a33', m: '#28404a', l: '#3d5c62', f: '#8f9be0', w: '#dfe4ff' }, STONE = { o: '#10141f', d: '#30384a', m: '#475069', l: '#67718c' };
const SETS = { grass: [['bush', GREEN], ['flower', GREEN], ['stone', GREY], ['bush', GREEN], ['flower', GREEN]], sand: [['cactus', GREEN], ['stone', SAND], ['stone', SAND]], snow: [['fir', COLD], ['stone', GREY], ['fir', COLD]], water: [['lily', GREEN], ['reed', GREEN], ['lily', GREEN], ['stone', GREY]], night: [['bush', DUSK], ['flower', DUSK], ['stone', STONE]], own: [['stone', GREY], ['bush', GREEN], ['flower', GREEN]], clear: [] };
const CELL = 64, pictures = new Map();

function picture(name, inks, ink) {
  const key = name + Object.values(inks).map(ink).join(''); if (pictures.has(key)) return pictures.get(key);
  const rows = SHAPES[name], c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((row, y) => [...row.toLowerCase()].forEach((k, x) => { if (inks[k]) { g.fillStyle = ink(inks[k]); g.fillRect(x, y, 1, 1); } })); pictures.set(key, c); return c;
}
const dice = (a, b) => { let n = (Math.imul(a, 374761393) ^ Math.imul(b, 668265263)) >>> 0; return () => { n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0; n = (n ^ (n >>> 16)) >>> 0; return n / 4294967296; }; };

/** What stands on a piece of ground, from far to near: [{ pic, x, y }], y - the bottom. line - where the animal's paws are, needed for the side view. */
export function scatter(land, { left, top, W, H, line, flat }) {
  const set = SETS[land.kind], seen = [];
  if (set.length) for (let j = flat ? 0 : Math.floor(top / CELL); j <= (flat ? 0 : Math.floor((top + H) / CELL) + 1); j++) for (let i = Math.floor(left / CELL) - 1; i <= Math.floor((left + W) / CELL); i++) {
    const roll = dice(i + 7, j + 3); roll(); if (roll() > .72) continue;
    const [name, inks] = set[Math.floor(roll() * set.length)]; seen.push({ pic: picture(name, inks, land.ink), x: Math.floor((i + roll() * .8) * CELL), y: flat ? line - 3 : Math.floor((j + roll() * .8) * CELL) });
  }
  return seen.sort((a, b) => a.y - b.y);
}
export function plant(g, land, { pic, x, y }, left, top) { g.fillStyle = land.shade; g.fillRect(x - left + 1, y - top - 1, pic.width - 1, 2); g.drawImage(pic, x - left, y - top - pic.height); }
/** Everything in the frame; between() draws the animal between what is behind it and what is in front. */
export function drawProps(g, land, box, between) {
  let drawn = false;
  for (const p of scatter(land, box)) { if (!drawn && p.y >= box.line) { drawn = true; between(); } plant(g, land, p, box.left, box.top); }
  if (!drawn) between();
}
