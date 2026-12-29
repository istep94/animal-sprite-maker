// Someone else's model is set up like ours: about a meter tall, feet on the ground, facing forward. The speed is measured along the way: a planted foot moves backward under the animal.
import * as THREE from 'three';

const v = new THREE.Vector3(), HALF = Math.PI / 2, FAST = .1;       // on our seven animals with a known speed the error is within 2%
/** way - how the model has already been turned: { turn, tilt }. */
export function createFit(gltf, way = { turn: 0, tilt: 0 }) {
  const holder = new THREE.Group(), tip = new THREE.Group(), meshes = []; tip.add(gltf.scene); holder.add(tip);
  gltf.scene.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
  const few = meshes.map((mesh) => { const n = mesh.geometry.attributes.position.count; return { mesh, step: Math.max(1, Math.floor(n / 1500)), n }; });
  /** Points of the model right now, in the world: every other one for a big model. */
  function* points() { for (const { mesh, step, n } of few) for (let i = 0; i < n; i += step) yield mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); }
  function bounds() { const b = new THREE.Box3(); for (const p of points()) b.expandByPoint(p); return b; }

  let { turn, tilt } = way;
  /** Put the model on the ground in its current pose: called in the stance. */
  function settle() {
    holder.scale.setScalar(1); holder.position.set(0, 0, 0); holder.rotation.y = 0; tip.rotation.set(tilt * -HALF, turn * HALF, 0, 'YXZ'); holder.updateMatrixWorld(true);
    const b = bounds(), size = b.getSize(new THREE.Vector3()), k = 1 / (Math.max(size.x, size.y, size.z) || 1), mid = b.getCenter(new THREE.Vector3());
    holder.scale.setScalar(k); holder.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); holder.updateMatrixWorld(true);
  }
  /** Where and how fast the ground moves under the feet, meters per second: from the lowest points that stayed low between neighboring poses. It takes the fastest ones, not the middle: at the start and end of a step the foot rolls and moves slower. ahead - the animation surely goes forward, even if the feet spend most of the time swinging the other way. The third number is how much of the time the ground moved this way. */
  function ground(show, long, ahead) {
    const n = 24, dt = long / n, speeds = []; let was = null;
    for (let i = 0; i <= n; i++) {
      show(Math.min(long, i * dt)); const now = []; let low = 9e9; for (const p of points()) { now.push(p.x, p.y, p.z); low = Math.min(low, p.y); }
      if (was) { const level = Math.max(low, was.low) + .025; let x = 0, z = 0, m = 0; for (let k = 0; k < now.length; k += 3) if (now[k + 1] < level && was.now[k + 1] < level) { x += now[k] - was.now[k]; z += now[k + 2] - was.now[k + 2]; m++; } if (m) speeds.push([x / m / dt, z / m / dt]); }
      was = { now, low };
    }
    if (speeds.length < n / 4) return [0, 0, 0]; const typical = (a, sure) => { const all = speeds.map((s) => s[a]).sort((p, q) => p - q), at = (k) => all[Math.floor((all.length - 1) * k)]; return sure || at(.5) < 0 ? Math.min(at(FAST), sure ? 0 : 9) : at(1 - FAST); }; const z = typical(1, ahead); return [typical(0), z, speeds.filter((s) => s[1] * z > 0).length / speeds.length];
  }
  return { scene: holder, settle, ground, way: () => ({ turn, tilt }), spin: (by) => { turn = (turn + by + 4) % 4; }, tip: () => { tilt = (tilt + 1) % 4; }, tall: () => { gltf.scene.updateMatrixWorld(true); const s = bounds().getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z) || 1; }, scale: () => holder.scale.x,
    drop() { gltf.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); } };
}
