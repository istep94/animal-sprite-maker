// Reads .fbx: Mixamo characters and animations, models from Blender, Maya and asset stores.
import { FBXLoader } from '../lib/loaders/FBXLoader.js';

export async function readFbx(bytes, shelf) { const scene = new FBXLoader(shelf.manager).parse(bytes, ''); return { scene, animations: scene.animations }; }
