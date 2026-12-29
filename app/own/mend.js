// Brings a model from any program to one form: one mesh has one material, the picture is in place, the faces know where they look.
import * as THREE from 'three';
import { BLANK, PICTURE } from './shelf.js';

/** A mesh with several materials is split into pieces, one material each: the stage shoots them separately. */
function split(mesh) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  for (const [i, material] of mesh.material.entries()) {
    const runs = mesh.geometry.groups.filter((r) => r.materialIndex === i), total = runs.reduce((a, r) => a + r.count, 0); if (!total) continue; const part = new THREE.BufferGeometry();
    for (const [name, from] of Object.entries(g.attributes)) { const n = from.itemSize, to = new from.array.constructor(total * n); let at = 0; for (const r of runs) { to.set(from.array.subarray(r.start * n, (r.start + r.count) * n), at); at += r.count * n; } part.setAttribute(name, new THREE.BufferAttribute(to, n, from.normalized)); }
    const piece = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(part, material) : new THREE.Mesh(part, material); piece.name = `${mesh.name}_${i}`; piece.position.copy(mesh.position); piece.quaternion.copy(mesh.quaternion); piece.scale.copy(mesh.scale);
    mesh.parent.add(piece); if (mesh.isSkinnedMesh) { piece.updateMatrixWorld(true); piece.bindMode = mesh.bindMode; piece.bind(mesh.skeleton, mesh.bindMatrix); }
  }
  for (const child of [...mesh.children]) mesh.parent.attach(child); mesh.removeFromParent(); mesh.geometry.dispose();
}
/** The color picture, when the model didn't name one but it lies next to it: if there is only one, that's it. */
function spare(shelf) {
  const list = shelf.files.filter((f) => PICTURE.test(f.name) && !/normal|rough|metal|spec|height|emis|occlusion|opacity|_(n|r|m|ao|orm)\./i.test(f.name)); return list.length > 1 ? list.find((f) => /base|albedo|diff|colou?r/i.test(f.name)) : list[0];
}
const empty = (map) => !map.image || map.image.src === BLANK || (map.isDataTexture && !map.image.data) || map.image.naturalWidth === 0;

export async function mend(scene, shelf) {
  const meshes = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) meshes.push(o); }); for (const m of meshes) if (Array.isArray(m.material)) split(m);
  const paints = new Set(); scene.traverse((o) => { if (!o.isMesh) return; paints.add(o.material); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); });
  for (const m of paints) if (m.map && empty(m.map)) { m.map = null; if (!shelf.missing.size) shelf.missing.add('its texture picture'); }
  const file = [...paints].every((m) => !m.map && !m.vertexColors) && spare(shelf);
  if (file) { const loader = shelf.manager.getHandler(file.name) ?? new THREE.TextureLoader(shelf.manager), map = await loader.loadAsync(file.name).catch(() => null); if (map) { map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; for (const m of paints) m.map = map; shelf.missing.clear(); } }
  for (const m of paints) if (m.map && !m.isMeshStandardMaterial && !m.isMeshBasicMaterial) m.color.set(0xffffff);      // .fbx and .mtl leave the default gray under the picture, and it darkens it
}
