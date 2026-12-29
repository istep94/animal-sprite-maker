// Reads .obj: it never has animations, so the animal is drawn standing. Colors lie next to it in the .mtl.
import { OBJLoader } from '../lib/loaders/OBJLoader.js';
import { MTLLoader } from '../lib/loaders/MTLLoader.js';

export async function readObj(bytes, shelf) {
  const text = new TextDecoder().decode(bytes), loader = new OBJLoader(shelf.manager), name = text.match(/^mtllib\s+(.+?)\s*$/m)?.[1], file = name && shelf.find(name);
  if (file) { const paints = new MTLLoader(shelf.manager).parse(await file.text(), ''); paints.preload(); loader.setMaterials(paints); } else if (name) shelf.missing.add(name);
  return { scene: loader.parse(text), animations: [] };
}
