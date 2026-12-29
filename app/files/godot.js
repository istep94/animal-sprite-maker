// For Godot 4: a sheet, ready animations (SpriteFrames, .tres) and a scene with the animal (.tscn). Paths inside are short, so the folder can go anywhere.
import { DIM } from '../palette.js';
import { HUGE, pages, paint } from './sheet.js';

const rgba = ([r, g, b], a = 255) => (a << 24 | b << 16 | g << 8 | r) >>> 0;      // the shadow is translucent and drawn right under the animal: in Godot it is one node
const text = (s) => JSON.stringify(s), num = (n) => String(Math.round(n * 1000) / 1000);
const dict = (pairs) => `{\n${pairs.map(([k, v]) => `${text(k)}: ${v}`).join(',\n')}\n}`;

function moves(art, list) {
  const region = [], shown = art.tags.map((t) => {
    const page = list.findIndex((p) => p.spots.has(t.from)), beat = art.frames[t.from].ms, frames = [];
    for (let i = t.from; i <= t.to; i++) { const [x, y] = list[page].spots.get(i); region.push(`[sub_resource type="AtlasTexture" id="f${i}"]\natlas = ExtResource("${page + 1}")\nregion = Rect2(${x}, ${y}, ${art.w}, ${art.h})\n`); frames.push(`{\n"duration": ${num(art.frames[i].ms / beat)},\n"texture": SubResource("f${i}")\n}`); }
    return `{\n"frames": [${frames.join(', ')}],\n"loop": ${t.loop},\n"name": &${text(t.name)},\n"speed": ${num(1000 / beat)}\n}`;
  }), steps = art.tags.map((t) => [t.name, art.frames.slice(t.from, t.to + 1).flatMap((f, i) => f.steps.map((s) => `{ "frame": ${i}, "paw": ${text(s.paw)}, "position": Vector2(${s.x}, ${s.y}) }`))]).filter(([, l]) => l.length).map(([n, l]) => [n, `[${l.join(', ')}]`]);
  return `[gd_resource type="SpriteFrames" format=3]\n\n${list.map((p, i) => `[ext_resource type="Texture2D" path=${text(`${p.name}.png`)} id="${i + 1}"]\n`).join('')}\n${region.join('\n')}\n[resource]\nanimations = [${shown.join(', ')}]\nmetadata/pixels_per_second = ${dict(Object.entries(art.paces).map(([k, v]) => [k, String(v)]))}\nmetadata/steps = ${dict(steps)}\n`;
}
/** The animal stands with its paws at the node's origin and is drawn without blur. */
const scene = (art, name) => `[gd_scene format=3]\n\n[ext_resource type="SpriteFrames" path=${text(`${name}.tres`)} id="1"]\n\n[node name=${text(name.replace(/(^|_)([a-z])/g, (_, a, l) => l.toUpperCase()))} type="AnimatedSprite2D"]\ntexture_filter = 1\nsprite_frames = ExtResource("1")\nanimation = &${text(art.tags[0].name)}\nautoplay = ${text(art.tags[0].name)}\ncentered = false\noffset = Vector2(${-art.w / 2}, ${art.foot - art.h})\n`;

export async function godot(art, name) {
  const list = pages(art, name, HUGE), files = {}, layers = [...(art.frames[0].shadow ? [['shadow', [0, rgba(art.night, DIM)]]] : []), ['px', [0, ...art.colors.map((c) => rgba(c))]]]; for (const p of list) files[`${p.name}.png`] = await paint(art, p, layers);
  return { ...files, [`${name}.tres`]: new Blob([moves(art, list)]), [`${name}.tscn`]: new Blob([scene(art, name)]) };
}
