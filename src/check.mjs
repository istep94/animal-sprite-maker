// Checks that the animal fits in the frame with its shadow and gear from all eight directions, that the layers recombine into the original image, and that walking and running have footsteps. Run NODE_PATH="$(npm root -g)" node src/check.mjs [cat dog …]
import { createRequire } from 'node:module';
import path from 'node:path';
import { ANIMALS } from '../app/animals.js';
import { serve } from './serve.mjs';
const { chromium } = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, 'x.js') : import.meta.url)('playwright'), server = await serve(), browser = await chromium.launch({ args: ['--enable-gpu'] });
const ask = process.argv.slice(2), who = ANIMALS.filter((a) => !ask.length || ask.includes(a.id)), bad = [], EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];
const open = async (a) => { const page = await browser.newPage(); page.on('pageerror', (e) => bad.push(`${a.id}: ${e.message}`)); await page.goto(`${server.address}/src/look.html`); await page.waitForFunction(() => document.title === 'ready'); return page; };
await Promise.all(who.flatMap((a) => [
  // model checks: all animations, three cameras, gear equipped
  ...[['side view', .12], ['3/4', .5], ['top view', 1]].map(async ([name, pitch]) => { const page = await open(a), list = await page.evaluate(([id, p]) => window.slack(id, p), [a.id, pitch]); if (list.length) bad.push(`${a.id} ${name}, does not fit: ${list.join(', ')}`); }),
  // close-up: frame edge
  (async () => { const page = await open(a); for (const [size, items] of [[128, a.set], [256, a.set.slice(1)]]) { const r = await page.evaluate((j) => window.make(j), { id: a.id, items, sides: EIGHT, detail: 4, look: { size, shadow: true }, dry: true }); if (r.edge.length) bad.push(`${a.id} ${size}, touches the edge: ${r.edge.join(' ')}`); } })(),
  // rendered pixels: what users will download first, at every size, plus a sequence
  (async () => { const page = await open(a); for (const size of [32, 48, 64, 96]) { const r = await page.evaluate((j) => window.make(j), { id: a.id, items: [...a.set, ...(size === 64 ? [a.chains[0].id] : [])], sides: EIGHT, detail: 6, look: { size, shadow: true }, dry: true }); if (r.edge.length) bad.push(`${a.id} ${size}, touches the edge: ${r.edge.join(' ')}`); if (r.colors > (a.worn ? 56 : 40)) bad.push(`${a.id} ${size}: colors ${r.colors}`); } console.log(`${a.id}: checked`); })(),
  // in full gear: layers, edge, steps for each paw
  (async () => { const page = await open(a), gear = a.gear.map(([m]) => m), r = await page.evaluate((j) => window.make(j), { id: a.id, items: a.set, sides: EIGHT, detail: 8, look: { gear, shadow: true }, dry: true }); if (r.torn) bad.push(`${a.id}: layers do not reproduce the image, mismatched pixels ${r.torn}`); if (r.edge.length) bad.push(`${a.id} with gear, touches the edge: ${r.edge.join(' ')}`); if (r.colors > 56) bad.push(`${a.id} with gear: colors ${r.colors}`); for (const [name, steps] of r.steps) if (/^(Walk|Run|Trot|Canter|Gallop)[ _]/.test(name)) for (const paw of Object.keys(a.paws)) if (steps.split(paw).length !== 2) bad.push(`${a.id} ${name}: paw ${paw} stepped ${steps.split(paw).length - 1} times`); console.log(`${a.id}: colors with gear ${r.colors}, tags with steps ${r.steps.filter((x) => x[1].trim()).length}`); })(),
]));
await browser.close(); server.close();
console.log(bad.length ? `TO FIX\n${bad.join('\n')}` : 'clean: frames, layers and steps are all in place');
process.exit(bad.length ? 1 : 0);
