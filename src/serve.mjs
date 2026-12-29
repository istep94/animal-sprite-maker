// Run the app locally with node src/serve.mjs [port]. Code comes directly from app and models from the pack archives, so edits need no rebuild. Listens only on this computer.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { model } from './models.mjs';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2' };

/** The site root serves the contents of app. Use /src/look.html to capture sheets. */
export async function serve(port = 0) {
  const server = createServer(async (q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]), name = url.match(/^\/models\/([\w-]+\.\w+)$/)?.[1], file = path.join(here, url.startsWith('/src/') ? url : `/app${url === '/' ? '/index.html' : url}`);
    try { if (!file.startsWith(here)) throw 0; const body = name ? await model(name) : await readFile(file); if (!body) throw 0; r.writeHead(200, { 'content-type': TYPES[path.extname(name ?? file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(body); } catch { r.writeHead(404); r.end(); }
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok); });
  return { address: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(`${(await serve(Number(process.argv[2] ?? 8770))).address}/`);
