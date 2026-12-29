// The whole path in a real browser: every size and palette, all four export kinds, and a model dropped in by hand. Run: node tests/smoke.cjs
const path = require('path');
(async () => {
  const { open, ready, save, bad, end } = await require('./open.cjs').start(), p = await open(), press = async (selector) => { await p.click(selector); await p.waitForTimeout(80); await ready(p); };
  for (const size of [32, 48, 96, 128, 256, 64]) await press(`#look button[value="${size}"]`);
  for (const palette of ['pico8', 'endesga32', 'db16', 'sweetie16', 'gameboy', 'original']) { await p.click('#palette'); await press(`.shelf [value=${palette}]`); await p.click('#palette'); }
  for (const [kind, ending] of [['aseprite', '.aseprite'], ['png', '.zip'], ['godot', '_godot.zip'], ['gif', '.gif']]) { const file = (await save(p, kind)).suggestedFilename(); if (!file.endsWith(ending)) bad.push(`${kind} saved as ${file}`); }
  await p.setInputFiles('#file', path.join(__dirname, '../app/models/wolf.glb')); await p.waitForFunction(() => document.querySelector('#face.cube')); await ready(p);
  if (await p.locator('.rows div button').count() < 40) bad.push('the wolf opened as a plain file lost its animations');
  await end('smoke: clean');
})().catch((e) => { console.log('FAILED', e.message); process.exit(1); });
