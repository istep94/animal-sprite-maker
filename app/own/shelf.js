// The shelf: everything the visitor gave at once. Archives are unpacked right here, pictures and parts of the model are taken from the shelf by name, never from the network.
import * as THREE from 'three';
import { TGALoader } from '../lib/loaders/TGALoader.js';

export const base = (path) => path.split(/[\\/]/).pop(), kindOf = (name) => name.split('.').pop().toLowerCase(), stem = (name) => base(name).replace(/\.\w+$/, '').toLowerCase();
export const PICTURE = /\.(png|jpe?g|webp|bmp|gif|tga)$/i, BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';

/** Archives as their contents, the rest as is. */
export async function unpack(files) {
  const out = [];
  for (const f of files) {
    if (kindOf(f.name) !== 'zip') { out.push(f); continue; }
    const { unzipSync } = await import('../lib/libs/fflate.module.js'); for (const [name, bytes] of Object.entries(unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: (e) => !/(^|\/)(__MACOSX|\.)/.test(e.name) && !e.name.endsWith('/') }))) out.push(new File([bytes], base(name)));
  }
  return out;
}

/** files - already without archives. missing - names of the pictures the model asked for that are not on the shelf. */
export function createShelf(files) {
  const have = new Map(files.map((f) => [f.name.toLowerCase(), f])), urls = new Map(), names = new Map(), missing = new Set(), manager = new THREE.LoadingManager(); let busy = false, done = null;
  /** A file by its name in the model; the picture may have been saved in another format. */
  function find(path) { const name = base(path).toLowerCase(); return have.get(name) ?? (PICTURE.test(name) ? files.find((f) => PICTURE.test(f.name) && stem(f.name) === stem(name)) : undefined); }
  manager.addHandler(/\.tga$/i, new TGALoader(manager));
  manager.setURLModifier((url) => {
    if (/^(data|blob):/.test(url)) return url; const name = decodeURIComponent(base(url)), f = find(name); if (!f) { missing.add(name); return BLANK; }
    if (!urls.has(f)) urls.set(f, URL.createObjectURL(f)); names.set(urls.get(f), name); return urls.get(f);
  });
  manager.onStart = () => { busy = true; }; manager.onLoad = () => { busy = false; done?.(); }; manager.onError = (url) => { missing.add(names.get(url) ?? 'one picture'); };
  return { files, manager, missing, find, settled: () => (busy ? new Promise((ok) => { done = ok; }) : Promise.resolve()), with: (more) => createShelf([...files.filter((f) => !more.some((m) => m.name.toLowerCase() === f.name.toLowerCase())), ...more]), drop() { for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); } };
}
