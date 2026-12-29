// Someone else's model file: read it right in the browser and say plainly what went wrong if it didn't work. The file never leaves the computer.
import { kindOf } from './shelf.js';
import { mend } from './mend.js';
import { Unfit } from './unfit.js';

const READ = { glb: ['./gltf.js', 'readGltf'], gltf: ['./gltf.js', 'readGltf'], vrm: ['./gltf.js', 'readGltf'], fbx: ['./fbx.js', 'readFbx'], obj: ['./obj.js', 'readObj'] };
export const isModel = (name) => kindOf(name) in READ, HOW = 'In Blender use File, Export, glTF 2.0 and pick the .glb format.';

/** { scene, animations, body }. body - there is something to draw: a file with just an animation has only bones. */
export async function openModel(file, shelf) {
  const [where, how] = READ[kindOf(file.name)];
  try {
    const model = await (await import(where))[how](await file.arrayBuffer(), shelf); await shelf.settled(); let body = 0; model.scene.traverse((o) => { if (o.isMesh) body += o.geometry.attributes.position?.count ?? 0; });
    if (body) await mend(model.scene, shelf); return { userData: {}, ...model, file, body };
  } catch (e) {
    if (e instanceof Unfit) throw e; console.error(e); if (/FBX version not supported/.test(e.message)) throw new Unfit('This .fbx is from an old version. Open it in Blender and export it as .glb.');
    throw new Unfit(`Couldn't read ${file.name}. It may be damaged. ${HOW}`);
  }
}
