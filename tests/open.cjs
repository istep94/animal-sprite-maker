// Shared test setup: start the app on a free port and open it in the browser. Leave any existing server untouched.
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
/** bars - with a scroll bar that takes up space, as visitors have it. */
exports.start = async ({ bars } = {}) => {
  const { serve } = await import(pathToFileURL(path.join(__dirname, '../src/serve.mjs')).href), server = await serve(), browser = await chromium.launch({ args: ['--enable-gpu'], ...(bars && { ignoreDefaultArgs: ['--hide-scrollbars'] }) }), bad = [];
  const ready = (p) => p.waitForFunction(() => document.getElementById('wait').hidden && !document.getElementById('film').classList.contains('busy') && document.getElementById('facts').textContent, null, { timeout: 15000 });
  /** before(page) - what to do before opening the page. context - one that retains state from previous pages. tip - leave the tip of the first visit on the screen. */
  const open = async ({ width = 960, height = 600, before, context, touch, tip } = {}) => {
    const c = context ?? await browser.newContext({ viewport: { width, height }, acceptDownloads: true, hasTouch: touch }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => bad.push(`error ${width}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && bad.push(`console ${width}: ${m.text()}`)); p.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await before?.(p); await p.goto(server.address); await ready(p); if (!tip) { await p.waitForTimeout(50); if (await p.locator('#hello').isVisible()) await p.click('#hello button'); } return p;
  };
  /** Select an animal: open the model picker and click the portrait. */
  const animal = async (p, id) => { await p.click('#model'); await p.click(`#animals button[value=${id}]`); await p.waitForFunction((i) => document.getElementById('name').textContent.toLowerCase().replace(' ', '_') === i, id); await ready(p); };
  /** Save a file through the save window and return the download; promised is what the window said would be in it. */
  const save = async (p, kind) => { await p.click('#export'); await p.click(`#saver .kinds [value=${kind}]`); const promised = await p.textContent('#saver .sum'), [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#save')]); await p.waitForFunction((n) => document.querySelector('.said').textContent === `Saved ${n}`, d.suggestedFilename()); await p.keyboard.press('Escape'); return Object.assign(d, { promised }); };
  /** Turn the animal until it faces this way: 0 looks down, then clockwise by eighths. */
  const turn = async (p, side) => { const by = ((+await p.getAttribute('#turn', 'data-side') - side) % 8 + 8) % 8; for (let i = 0; i < Math.min(by, 8 - by); i++) await p.click(by < 5 ? '#right' : '#left'); if (+await p.getAttribute('#turn', 'data-side') !== +side) bad.push(`could not turn to side ${side}`); };
  /** Choose the background; in a narrow window the swatches open from a button. */
  const ground = async (p, name) => { if (!await p.locator('#grounds').isVisible()) await p.click('#ground'); await p.click(`#grounds [value=${name}]`); };
  /** Tick everything in the list or nothing. */
  const tick = async (p, what) => { const b = p.locator('.tally button'); if (await b.getAttribute('value') === 'none') await b.click(); if (what === 'all') await b.click(); };
  const end = async (fine) => { await browser.close(); server.close(); console.log(bad.length ? `TO FIX\n${[...new Set(bad)].join('\n')}` : fine); process.exit(bad.length ? 1 : 0); };
  return { address: server.address, browser, bad, open, ready, animal, turn, ground, tick, save, end };
};
