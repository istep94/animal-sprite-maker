// Reads .glb, .gltf and .vrm. The decoders are heavy, so only the needed one is loaded: the file header says what is compressed.
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { Unfit } from './unfit.js';

/** The model description as text: the first chunk of a .glb, or the whole .gltf. */
function header(bytes) {
  const v = new DataView(bytes); if (bytes.byteLength > 20 && v.getUint32(0, true) === 0x46546c67) return new TextDecoder().decode(new Uint8Array(bytes, 20, Math.min(v.getUint32(12, true), bytes.byteLength - 20)));
  return new TextDecoder().decode(bytes);
}
export async function readGltf(bytes, shelf) {
  const facts = JSON.parse(header(bytes)), used = facts.extensionsUsed ?? [], lost = (facts.buffers ?? []).find((b) => b.uri && !b.uri.startsWith('data:') && !shelf.find(decodeURIComponent(b.uri)));
  if (lost) throw new Unfit(`This model also needs ${decodeURIComponent(lost.uri)}. Choose both files together.`);
  if (facts.extensionsRequired?.includes('KHR_texture_basisu')) throw new Unfit('The pictures on this model are in KTX2 format, which this tool can\'t open. Export it with PNG or JPG textures.');
  const loader = new GLTFLoader(shelf.manager);
  if (used.includes('KHR_draco_mesh_compression')) { const { DRACOLoader } = await import('../lib/loaders/DRACOLoader.js'); loader.setDRACOLoader(new DRACOLoader().setDecoderPath(new URL('../lib/draco/', import.meta.url).href)); }
  if (used.some((x) => x.endsWith('_meshopt_compression'))) loader.setMeshoptDecoder((await import('../lib/libs/meshopt_decoder.module.js')).MeshoptDecoder);
  return loader.parseAsync(bytes, '');
}
