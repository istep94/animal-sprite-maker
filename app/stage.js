// The stage: model, camera and shots of a frame. Color without light, direction of the faces, tags (far leg, gear, eye, lid) and the shadow on the ground. pixels.js decides what to make of them.
import * as THREE from 'three';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';
import { createPoser } from './sequence.js';
import { EYE, HEAD, LEG, LID, sideOf } from './bones.js';

/** How finely to shoot: ss - how many times larger the shot is than the pixel frame, pad - margin around the frame in pixels: the outline and the measuring error, one pixel for every 96. */
const USUAL = { ss: 4, pad: 2 };
const TALL = 8192;                         // height of the shared shot: frames are stacked in a column and read at once, one by one the graphics card is three times slower

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0);
const SURFACE = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], OPEN = [];      // what is hidden by water or earth is not drawn
let spare = new Uint8Array(0);             // the last shots: new memory for every frame of a large animal costs more than reading it

const LEFT = .6, RIGHT = 1, half = (name) => (sideOf(name) > 0 ? RIGHT : LEFT);      // left and right differ in the brightness of the tag
/** The tag of every vertex: red is a leg, green is an eye, blue is a lid. */
function mark(mesh, isGear) {
  const g = mesh.geometry, n = g.attributes.position.count, out = new Float32Array(n * 3), { skinIndex, skinWeight } = g.attributes, bones = mesh.skeleton?.bones ?? [], of = (test, i) => { for (let k = 0; k < 4; k++) { const name = bones[skinIndex.getComponent(i, k)]?.name ?? ''; if (test.test(name)) return half(name); } return 0; };
  for (let i = 0; i < n; i++) {
    let leg = 0, lid = 0, eye = 0;
    if (skinIndex) for (let k = 0; k < 4; k++) { const name = bones[skinIndex.getComponent(i, k)]?.name ?? '', w = skinWeight.getComponent(i, k); if (EYE.test(name)) eye += w; else if (LID.test(name)) lid += w; else if (LEG.test(name)) leg += w; }
    out.set(isGear ? [0, 0, 0] : [leg > .5 ? of(LEG, i) : 0, eye > .5 ? of(EYE, i) : 0, lid > .5 ? of(LID, i) : 0], i * 3);
  }
  g.setAttribute('mark', new THREE.BufferAttribute(out, 3));
}

const STEP = [-1, -.5, 0, .5, 1], WAYS = STEP.flatMap((x) => STEP.flatMap((y) => STEP.map((z) => [x, y, z]))).filter((d) => d.some((c) => Math.abs(c) === 1)).map((d) => { const n = Math.hypot(...d); return d.map((c) => c / n); });
/** The outermost vertices of every bone and every joint in all directions: they measure the frame quickly and don't lose the tip of a tail, as taking every fifth vertex did. */
function corners(mesh) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes, best = new Map(), out = new Set();
  for (let i = 0; i < position.count; i++) {
    let bone = 0, most = -1, half = -1, next = .25;      // a vertex at a joint follows two bones: these are measured separately, otherwise a sitting raccoon lost the edge of its back
    if (skinIndex) { for (let k = 0; k < 4; k++) if (skinWeight.getComponent(i, k) > most) { most = skinWeight.getComponent(i, k); bone = skinIndex.getComponent(i, k); } for (let k = 0; k < 4; k++) if (skinIndex.getComponent(i, k) !== bone && skinWeight.getComponent(i, k) > next) { next = skinWeight.getComponent(i, k); half = skinIndex.getComponent(i, k); } bone = bone * 1000 + half; }
    if (!best.has(bone)) best.set(bone, WAYS.map(() => ({ far: -9e9, i })));
    best.get(bone).forEach((b, w) => { const [x, y, z] = WAYS[w], far = x * position.getX(i) + y * position.getY(i) + z * position.getZ(i); if (far > b.far) { b.far = far; b.i = i; } });
  }
  for (const list of best.values()) for (const b of list) out.add(b.i);
  return [...out];
}

/** The meshes of the model sorted into materials for the shots. far - which leg is the far one: left (-1), right (1) or, when the animal shows its face or back and the sides are equal, the deeper one (0). In the tag shot the far leg is full red, the near one half red, and the gear a third. */
function dress(root, gear, back, far) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  return meshes.map((mesh) => {
    mesh.frustumCulled = false;
    const own = mesh.material, isGear = gear.includes(mesh.name), tag = new THREE.MeshBasicMaterial({ side: own.side }), shade = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mark(mesh, isGear);
    tag.onBeforeCompile = (s) => {
      s.uniforms.back = back; s.uniforms.far = far; s.uniforms.gear = { value: isGear ? .3 : 0 };
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 mark; uniform vec4 back; uniform float far; varying vec4 vMark;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nfloat limb = step(.3, mark.r); vMark = vec4(limb, mark.gb, limb * (far == 0. ? step(back.w, dot((modelMatrix * vec4(transformed, 1.)).xyz, back.xyz)) : step(.8, mark.r) == step(0., far) ? 1. : 0.));');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float gear; varying vec4 vMark;\nvoid main() {').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(max(gear, step(.5, vMark.r) * (vMark.a > .5 ? 1. : .42)), vMark.gb, 1.);').replace('#include <colorspace_fragment>', '');
    };
    shade.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 ground = modelMatrix * vec4(transformed, 1.), mvPosition = viewMatrix * ground; ground.y = 0.; gl_Position = projectionMatrix * viewMatrix * ground;'); };      // shadow: the same animal pressed flat to the ground; mvPosition is where it was before that, so what is below the surface is cut off here too
    return { mesh, corners: corners(mesh), shade, color: new THREE.MeshBasicMaterial({ map: own.map, color: own.color, vertexColors: own.vertexColors, side: own.side, alphaTest: own.alphaTest || (own.transparent && own.map ? .5 : 0) }), normal: new THREE.MeshNormalMaterial({ side: own.side }), tag, isGear, map: own.map, swaps: mesh.userData.gltfExtensions?.KHR_materials_variants?.mappings };
  });
}

/** model - the address of a .glb or a model that is already read. worn - which gear is on from the start. coats - coats that are separate pictures: { name: address }. Coats inside the model are found by themselves. */
export async function createStage(model, { gear = [], worn = [], stand, beats, cut, coats = {} }) {
  const gltf = typeof model === 'string' ? await new GLTFLoader().loadAsync(model) : model, scene = new THREE.Scene(), root = gltf.scene;
  scene.add(root);
  const back = { value: new THREE.Vector4() }, far = { value: 0 }, parts = dress(root, gear, back, far), poser = createPoser(root, gltf.animations, { beats, cut }), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 200), v = new THREE.Vector3();
  let long = 0;                              // length of the standing animal, meters
  const trunk = new THREE.Vector3();
  const skull = parts.flatMap((p) => p.mesh.skeleton?.bones ?? []).find((b) => HEAD.test(b.name)), rest = skull?.scale.clone();
  /** The head is larger than in the model: in a small sprite you can't see the face otherwise. 1 is as in the model. */
  const head = (k) => { if (skull) poser.after = () => skull.scale.copy(rest).multiplyScalar(k); };
  /** The middle of the head in meters for a pose: between the head bone and the eyes; without a head it is the point under the animal. */
  const face = (frame) => { poser.show(frame.parts); const list = [skull, ...balls].filter(Boolean).map((b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)); return list.reduce((a, p) => a.addScaledVector(p, 1 / list.length), new THREE.Vector3()); };
  const balls = ['l', 'r'].map((s) => parts.flatMap((p) => p.mesh.skeleton?.bones ?? []).find((b) => new RegExp(`^eye[._]?${s}$`, 'i').test(b.name))), spot = new THREE.Vector3();
  const wear = (on) => { for (const p of parts) if (p.isGear) p.mesh.visible = on === true || (Array.isArray(on) && on.includes(p.mesh.name)); };
  wear(worn);
  const inside = gltf.userData.gltfExtensions?.KHR_materials_variants?.variants?.map((v) => v.name) ?? [];
  async function coat(name) {
    const k = inside.indexOf(name), sheet = coats[name] && await new THREE.TextureLoader().loadAsync(coats[name]);
    await Promise.all(parts.map(async (p) => {
      const swap = p.swaps?.find((m) => m.variants.includes(k));
      const map = swap ? (await gltf.parser.getDependency('material', swap.material)).map : sheet ? Object.assign(sheet, { flipY: false, colorSpace: p.map.colorSpace, magFilter: p.map.magFilter, minFilter: p.map.minFilter, wrapS: p.map.wrapS, wrapT: p.map.wrapT, needsUpdate: true }) : p.map;
      p.color.map = map;
    }));
  }

  const aim = (yaw, pitch) => { camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 60, Math.sin(pitch) * 60, Math.cos(yaw) * Math.cos(pitch) * 60); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true); back.value.set(-Math.sin(yaw), 0, -Math.cos(yaw), long * .015); };
  const limbs = (parts.find((p) => !p.isGear && p.mesh.skeleton)?.mesh.skeleton.bones ?? []).filter((b) => LEG.test(b.name) && sideOf(b.name) && !LEG.test(b.parent?.name ?? '')), sides = [-1, 1].map((s) => limbs.filter((b) => sideOf(b.name) === s));
  /** Which side of the animal is farther from the camera in this pose. It is judged by hips and shoulders: the paws swing back and forth in a walk, and these stay in place. */
  function flank() {
    if (!sides[0].length || !sides[1].length) return 0;
    const [l, r] = sides.map((list) => list.reduce((a, b) => a.add(spot.setFromMatrixPosition(b.matrixWorld)), new THREE.Vector3()).divideScalar(list.length)), across = r.sub(l), turn = across.dot(back.value) / across.length(); return Math.abs(turn) < .5 ? 0 : Math.sign(turn);      // less than half: the animal shows its face or back and is just swaying
  }
  /** How much room the pose takes on screen, in meters from the point under the animal. */
  function reach(box, step = 3) {
    for (const { mesh } of parts) if (mesh.visible) for (let i = 0; i < mesh.geometry.attributes.position.count; i += step) {
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      box.l = Math.min(box.l, v.x); box.r = Math.max(box.r, v.x); box.b = Math.min(box.b, v.y); box.t = Math.max(box.t, v.y);
    }
    return box;
  }
  /** Soles. names specifies the bone for each paw. Returns a function that finds the lowest point of each paw in the current pose, in meters. mid gives the center of the paw along the direction of travel. */
  function soles(names) {
    const plain = (s) => s.replace(/[^a-z0-9]/gi, ''), solid = parts.filter((p) => !p.isGear && p.mesh.skeleton), skin = (bone) => solid.map(({ mesh }) => {
      const { skinIndex, skinWeight } = mesh.geometry.attributes, mine = mesh.skeleton.bones.map((b) => { for (let o = b; o; o = o.parent) if (o === bone) return true; return false; }), list = [];
      for (let i = 0; i < skinIndex.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (mine[skinIndex.getComponent(i, k)]) w += skinWeight.getComponent(i, k); if (w > .5) list.push(i); }
      return { mesh, list };
    });
    const feet = names.map((name) => { let bone = solid.flatMap((p) => p.mesh.skeleton.bones).find((b) => plain(b.name) === plain(name)); for (; bone?.isBone; bone = bone.parent) { const foot = skin(bone); if (foot.some((f) => f.list.length)) return foot; } return []; });      // the pirate has no foot geometry on the wooden leg, so use the shin
    return () => feet.map((foot) => { let low = null, sum = 0, n = 0; for (const { mesh, list } of foot) for (const i of list) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); sum += v.z; n++; if (!low || v.y < low.y) low = { x: v.x, y: v.y, z: v.z }; } return low && { ...low, mid: sum / n }; });
  }
  const empty = () => ({ l: 9e9, r: -9e9, b: 9e9, t: -9e9 });

  /** Pixels per meter. The standing animal fits within size in side view. All animations and directions use the same scale, so the animal stays the same height even when you remove the horns or add a saddle. */
  function scale(size, pitch) { const on = parts.map((p) => p.mesh.visible); wear(worn); poser.show([[stand, 0, 1]]); aim(Math.PI / 2, pitch); const b = reach(empty()); parts.forEach((p, i) => { p.mesh.visible = on[i]; }); long = b.r - b.l; return size * .92 / Math.max(b.r - b.l, b.t - b.b); }

  /** How far the poses extend sideways, up and down from the point under the animal across all directions, in meters. shadow includes the shadow. exact measures every vertex instead of just the outermost ones. */
  function extent(frames, yaws, pitch, shadow, exact) {
    const views = yaws.map((yaw) => { aim(yaw, pitch); return camera.matrixWorldInverse.elements.slice(); }); let side = 0, top = -9e9, low = 9e9;
    for (const f of frames) {
      poser.show(f.parts);
      for (const { mesh, corners: some } of parts) if (mesh.visible) for (let k = 0, n = exact ? mesh.geometry.attributes.position.count : some.length; k < n; k++) {
        const i = exact ? k : some[k];
        mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
        if (poser.cut && v.y < 0) v.y = 0;
        for (const e of views) { side = Math.max(side, Math.abs(e[0] * v.x + e[4] * v.y + e[8] * v.z)); const flat = e[1] * v.x + e[9] * v.z, y = flat + e[5] * v.y; if (poser.cut && flat < low) low = flat; if (y > top) top = y; if (y < low) low = y; if (shadow && flat < low) low = flat; if (shadow && flat > top) top = flat; }
      }
    }
    return { side, top, low };
  }
  /** A single frame that fits every pose from every direction. Gives the frame size and the position of the point under the animal. */
  function cell(frames, yaws, pitch, ppm, shadow, { pad } = USUAL) {
    return around(extent(frames, yaws, pitch, shadow), ppm, pad);
  }
  function around({ side, top, low }, ppm, pad) {
    const w = Math.ceil(side * ppm + pad) * 2, up = Math.ceil(top * ppm + pad), down = Math.ceil(-low * ppm + pad), even = (n) => Math.ceil(n / 8) * 8;
    return { w: even(w), h: even(up + down), foot: down + Math.floor((even(up + down) - up - down) / 2) };
  }

  /** How many frames of this size fit in one batch. */
  const room = (box, shadow, { ss } = USUAL) => Math.max(1, Math.floor(TALL / (box.h * ss * (shadow ? 4 : 3))));
  /** Take shots of consecutive poses, up to room(). Stack all passes vertically on one canvas and read them back in one go. The next call writes over these shots; keep - give them memory of their own. */
  function shoot(frames, yaw, pitch, ppm, box, shadow, { ss, keep } = USUAL) {
    const W = box.w * ss, H = box.h * ss, kinds = ['color', 'normal', 'tag', ...(shadow ? ['shade'] : [])], gl = renderer.getContext(), all = H * kinds.length * frames.length, size = W * H * 4;
    if (renderer.domElement.width !== W || renderer.domElement.height < all) renderer.setSize(W, all, false);
    renderer.setScissorTest(true); aim(yaw, pitch);
    Object.assign(camera, { left: -box.w / 2 / ppm, right: box.w / 2 / ppm, bottom: -box.foot / ppm, top: (box.h - box.foot) / ppm }); camera.updateProjectionMatrix();
    const shots = frames.map((frame, i) => {
      poser.show(frame.parts); far.value = flank(); renderer.clippingPlanes = poser.cut ? SURFACE : OPEN;
      kinds.forEach((kind, k) => { const y = (i * kinds.length + k) * H; renderer.setViewport(0, y, W, H); renderer.setScissor(0, y, W, H); for (const p of parts) p.mesh.material = p[kind]; renderer.render(scene, camera); });
      const eyes = balls.map((b) => { if (!b) return null; spot.setFromMatrixPosition(b.matrixWorld).applyMatrix4(camera.matrixWorldInverse); return { x: box.w / 2 + spot.x * ppm, y: box.h - box.foot - spot.y * ppm }; });      // eye positions in the frame, in pixels
      trunk.set(0, 0, 0); for (const b of limbs) trunk.addScaledVector(spot.setFromMatrixPosition(b.matrixWorld), 1 / limbs.length); trunk.applyMatrix4(camera.matrixWorldInverse);      // the center of the torso anchors the dithering pattern for shading
      return { w: box.w, h: box.h, ss, eyes, trunk: [Math.round(trunk.x * ppm), Math.round(trunk.y * ppm)] };
    });
    const bytes = size * kinds.length * frames.length; if (!keep && spare.length < bytes) spare = new Uint8Array(bytes); const pixels = keep ? new Uint8Array(bytes) : spare; gl.readPixels(0, 0, W, all, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    shots.forEach((s, i) => kinds.forEach((kind, k) => { const at = (i * kinds.length + k) * size; s[kind] = pixels.subarray(at, at + size); }));
    return shots;
  }
  /** Release all GPU resources when switching models. */
  const drop = () => { for (const p of parts) for (const m of [p.color, p.normal, p.tag, p.shade]) m.dispose(); };
  return { poser, drop, extent, around, bones: () => [...new Set(parts.flatMap((p) => p.mesh.skeleton?.bones ?? []))], has: { head: Boolean(skull), eyes: balls.some(Boolean) }, head, face, coat, wear, scale, soles, extent, cell, room, shoot, length: () => long };
}
