// Shared test setup: start the app on a free port and open it in the browser. Leave any existing server untouched.
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
exports.start = async () => {
  const { serve } = await import(pathToFileURL(path.join(__dirname, '../src/serve.mjs')).href), server = await serve(), browser = await chromium.launch({ args: ['--enable-gpu'] }), bad = [];
  const ready = (p) => p.waitForFunction(() => document.getElementById('wait').hidden && !document.getElementById('film').classList.contains('busy') && document.getElementById('facts').textContent, null, { timeout: 15000 });
  /** before(page) - what to do before opening the page. kept - a context that retains state from previous pages. */
  const open = async ({ width = 960, height = 600, before, context, touch } = {}) => {
    const c = context ?? await browser.newContext({ viewport: { width, height }, acceptDownloads: true, hasTouch: touch }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => bad.push(`error ${width}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && bad.push(`console ${width}: ${m.text()}`)); p.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await before?.(p); await p.goto(server.address); await ready(p); return p;
  };
  /** Select an animal: open the model picker and click the portrait. */
  const animal = async (p, id) => { await p.click('#model'); await p.click(`#animals button[value=${id}]`); await p.waitForFunction((i) => document.getElementById('name').textContent.toLowerCase() === i, id); await ready(p); };
  /** Save a file through the Export dialog and return the download. */
  const save = async (p, kind) => { await p.click('#export'); await p.click(`#saver .kinds [value=${kind}]`); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#save')]); await p.waitForFunction((n) => document.querySelector('.said').textContent === `Saved ${n}`, d.suggestedFilename()); await p.keyboard.press('Escape'); return d; };
  const end = async (fine) => { await browser.close(); server.close(); console.log(bad.length ? `TO FIX\n${[...new Set(bad)].join('\n')}` : fine); process.exit(bad.length ? 1 : 0); };
  return { address: server.address, browser, bad, open, ready, animal, save, end };
};
