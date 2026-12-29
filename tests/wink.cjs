// Check for eye flicker while walking and running. Count how often the eye closes and opens in a short cycle for every animal in all eight directions. One blink per cycle is intentional. Run: NODE_PATH="$(npm root -g)" node tests/wink.cjs [cat …]
const { chromium } = require('playwright'), ask = process.argv.slice(2);
(async () => {
  const url = (file) => require('url').pathToFileURL(require('path').join(__dirname, '..', file)).href, { ANIMALS } = await import(url('app/animals.js')), { serve } = await import(url('src/serve.mjs')), server = await serve(), b = await chromium.launch({ args: ['--enable-gpu'] }), queue = ANIMALS.map((a) => a.id).filter((id) => !ask.length || ask.includes(id)), bad = []; let seen = 0;
  await Promise.all([1, 2, 3, 4].map(async () => {
    const p = await b.newPage(); p.on('pageerror', (e) => bad.push(e.message)); await p.goto(`${server.address}/src/look.html`); await p.waitForFunction(() => document.title === 'ready');
    for (let id; (id = queue.shift());) {
      const got = await p.evaluate(async (id) => {
        const { createStage } = await import('/stage.js'), { createSprites } = await import('/sprites.js'), { ANIMALS } = await import('/animals.js'), a = ANIMALS.find((x) => x.id === id), out = [];
        const stage = await createStage(`/models/${id}.glb`, { gear: a.gear.map(([m]) => m), worn: a.worn, stand: a.stand, beats: a.beats, cut: a.cut, coats: {} }), clips = (await (await fetch(`/models/${id}.json`)).json()).clips, sprites = createSprites(stage, a), iris = sprites.set({ size: 64, view: 'three', colors: 6, line: true, shadow: false, eyes: 'big', gear: [], head: a.head }).eye + 2;
        for (const c of clips.filter((x) => x.loop && x.seconds < 1.3 && x.speed > 0)) for (const side of [0, 1, 2, 3, 4, 5, 6, 7]) { const list = sprites.frames({ id: c.name, loop: true }, 8), frames = await sprites.draw(list, side, sprites.box(list, [side]), { loop: true }); out.push([c.name, side, frames.map((f) => (f.px.includes(iris) ? 'o' : '-')).join('')]); }
        return out;
      }, id);
      for (const [name, side, line] of got) { seen++; const turns = [...line].filter((c, i) => c !== line.at(i - 1)).length; if (turns > 2 || (turns && line.split('-').length - 1 > 3 && line.split('o').length - 1 > 3)) bad.push(`${id} ${name} direction ${side}: ${line}`); }
    }
  }));
  await b.close(); server.close(); console.log(`cycles ${seen}`); console.log(bad.length ? bad.join('\n') : 'eyes: no flicker'); process.exit(bad.length ? 1 : 0);
})();
