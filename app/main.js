// The app: what is chosen and what of it to show. sprites.js makes the frames, export.js makes the files, picker, moves, looks, film and saver draw the panels.
import { ANIMALS, PACKS } from './animals.js';
import { createStage } from './stage.js';
import { createSprites, PITCH, SIDES } from './sprites.js';
import { createSteps } from './steps.js';
import { createLibrary } from './library.js';
import { busy, mix, repaint } from './palette.js';
import { colorsOf, createSwatches, FILES, NONE, OWN, PALETTE_NAMES } from './swatches.js';
import { groundOf } from './ground.js';
import { createField } from './field.js';
import { createFilm } from './film.js';
import { createChase } from './chase.js';
import { createZoom } from './zoom.js';
import { createOrbit } from './orbit.js';
import { createPicker, CUBE, lines } from './picker.js';
import { createIntake } from './intake.js';
import { createMoves, MOVE_GROUPS } from './moves.js';
import { createLooks, OPTIONS } from './looks.js';
import { createSaver, KINDS } from './saver.js';
import { sign } from './icons.js';
import { createViews } from './views.js';
import { createCompass, createGrounds, GROUND_NAMES } from './bars.js';
import { el, hex, pressed, rgb } from './controls.js';
import { isColor, oneOf, recall, remember, someOf } from './memory.js';
import { FACES } from './faces/index.js';
import { gather, gatherAll, give } from './export.js';
import { gif } from './files/gif.js';

const $ = (id) => document.getElementById(id), rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize), narrow = () => window.innerWidth < 860;
const spaced = (s) => s.replace(/(?<=[a-z])[A-Z]/g, (c) => ` ${c.toLowerCase()}`), any = (list) => list[Math.floor(Math.random() * list.length)], EIGHT = [0, 1, 2, 3, 4, 5, 6, 7], FILE_SIDES = { 1: [6], 4: [0, 2, 4, 6], 8: EIGHT };

// What the visitor chose. Shared things are in state, those of each animal in state.own[animal]: coat, gear, head, animation, ticks and colors. The visitor's own model is not remembered: the file stays with them.
const kept = recall(), was = kept.look ?? {};
const state = { animal: oneOf(kept.animal, ANIMALS.map((a) => a.id), ANIMALS[0].id), detail: oneOf(kept.detail, OPTIONS.detail, 8), side: oneOf(kept.side, EIGHT, 7), all: kept.all === true, sides: oneOf(kept.sides, [1, 4, 8], 8), herd: false, kind: oneOf(kept.kind, Object.keys(KINDS), 'aseprite'), ground: oneOf(kept.ground, GROUND_NAMES, 'grass'), color: isColor(kept.color) ? kept.color : '#5b6ee1', turned: kept.turned === true, folded: new Set(someOf(kept.folded, MOVE_GROUPS, [])), zoom: kept.zoom > 0 && kept.zoom < 20 ? kept.zoom : 1, own: kept.own && typeof kept.own === 'object' ? kept.own : {}, swatch: someOf(kept.swatch, { includes: isColor }, []),
  look: { size: oneOf(was.size, OPTIONS.size, 64), view: oneOf(was.view, OPTIONS.view, 'three'), eyes: oneOf(was.eyes, OPTIONS.eyes, 'big'), colors: Math.min(10, Math.max(2, Math.round(was.colors) || 6)), line: was.line !== false, shadow: was.shadow !== false, dither: was.dither === true, palette: oneOf(was.palette, PALETTE_NAMES, NONE) } };
let styled = 0;                             // how many times the look has changed: it tells when a camera tilt is no longer needed
let animal, mine, stage, sprites, steps, palette, library, items, item, coat, picked, own = null, land = null, ours = state.animal, turn = 0, called = 0;
const ready = new Map(), only = () => colorsOf(state.look.palette, state.swatch.map(rgb)), look = (m = mine) => ({ ...state.look, only: only(), gear: m.gear, head: m.head, ...(m.colors && { colors: m.colors }) }), keep = () => { const { own: ownOnes, herd, ...rest } = state, { own: _, ...animals } = ownOnes; remember({ ...rest, folded: [...state.folded], animal: ours, own: animals }); };
const wait = (text) => { $('wait').hidden = !text; $('wait').textContent = text ?? ''; }, bar = (done) => { $('film').classList.toggle('busy', done !== undefined); $('film').style.setProperty('--done', done ?? 0); };
const oops = (text) => { $('oops').hidden = !text; $('oops').firstChild.textContent = text ?? ''; };

const free = () => { const r = rem(), { clientWidth: w, clientHeight: h } = $('stage'); return { x: 0, y: 2.25 * r, w, h: h - (narrow() ? 6 : state.all ? 9 : 4) * r }; };
const zoom = createZoom(state.zoom, { onchange: (n) => { state.zoom = n; field.redraw(); keep(); }, onedge: (least, most) => { $('far').disabled = least; $('close').disabled = most; } });
const field = createField($('field'), $('real').firstElementChild, { free, zoom, onframe: (k) => film.at(k) });
const film = createFilm($('strip'), (k) => { play(false); field.seek(k); });
const chase = createChase($('scene'), { free, zoom });
const intake = createIntake($('file'), $('drop'), openFiles);
const picker = createPicker($('picker'), $('model'), { animals: ANIMALS, packs: PACKS, pick: (id) => choose(id).catch(fail), own: () => choose('own').catch(fail), file: intake.ask });
const moves = createMoves($('moves'), { folded: state.folded, onfold: keep, onpick: (i) => { item = i; mine.item = i.id; chasing(false); moves.show(i); show(); keep(); }, ontick: (set) => { picked = set; mine.picked = [...set]; keep(); }, onadd: () => intake.ask() });
const views = createViews(OPTIONS.view);
const swatches = createSwatches({ pick: (name) => limited(name), mine: (list) => { state.swatch = list.map(hex); limited(OWN); } }); swatches.set(state.look.palette, state.swatch.map(rgb));
/** Another palette: animals, ground and shadows all come from it. */
function limited(name) { state.look.palette = name; if (palette) restyle(); }
const looks = createLooks($('look'), views.pictures, swatches, {
  coat: async (v) => { coat = mine.coat = v; keep(); await stage.coat(v); restyle(); },
  look: (key, v) => { const was = state.look.view; if (key in state.look && !(key === 'colors' && mine.colors)) state.look[key] = v; else mine[key] = v; keep(); if (key === 'view') tilt(was, v); else restyle(); },
  detail: (v) => { state.detail = v; keep(); library.close(); library = createLibrary(sprites, v); moves.count(frames); show(); },
  paint: (i, c) => { const from = i === 'eye' ? 'eye' : palette.fresh[i], list = mine.paints[inkwell()] ??= [], same = list.find((p) => String(p.from) === String(from)); if (same) same.to = c; else list.push({ from, to: c }); if (palette.only) palette.pins[i] = c; else if (i === 'eye') palette.iris = c; else palette.paints[i] = c; const { colors } = mix(palette); if (palette.only) { looks.paints(palette, true); lay(); } field.colors(colors); film.tint({ colors }); chase.colors(colors); views.tint(colors); keep(); },
  reset: () => { delete mine.paints[inkwell()]; keep(); restyle(); },
  spin: () => { own.spin(); refit(); }, tip: () => { own.tip(); refit(); },
});
/** Where the visitor's custom colors are: separate for every coat and every ready palette. */
const inkwell = (c = coat) => (only() ? `${c}/${state.look.palette}` : c);
/** The colors of an animal in the current look, with what the visitor repainted. */
function inked(from, m) { const p = from.set(look(m)); p.fresh = p.paints.map((c) => c.slice()); repaint(p, m.paints[m.coat] ?? [], p.only ? m.paints[inkwell(m.coat)] ?? [] : []); return p; }
const frames = (i) => sprites.frames(i, state.detail).length;
const goes = (list, side, lean) => { const speeds = new Map(items.map((i) => [i.id, i.speed ?? 0])); return list.map((f) => sprites.travel(speeds.get(f.clip) ?? 0, side, lean).map((v) => v * f.ms / 1000)); };

/** Show the chosen animation. A new long one plays at once while its end is still being drawn; keepFrame - the same animation in another look, the old picture waits for the new one. */
async function show(keepFrame) {
  if (!library) return;                     // the animal is still loading and will show up by itself
  const me = ++turn, alive = () => me === turn, r = library.reel(item), { list, size } = r, need = state.all ? EIGHT : [state.side], count = list.length * need.length, marks = steps.mark(list, item.loop);
  const clip = { ...size, room: r.room ??= sprites.room(list), main: state.all ? state.side : 0, across: state.all ? 4 : 1, ms: list.map((f) => f.ms), go: state.all ? null : goes(list, state.side), flat: state.look.view === 'side' && !state.all, colors: palette.colors };
  const head = () => { $('clip').textContent = item.title; $('facts').textContent = `${size.w} x ${size.h} px${item.speed ? `, ${sprites.pace(item.speed)} px/s` : ''}`; $('loop').hidden = !animal.own || item.still; $('loop').setAttribute('aria-pressed', item.loop); };
  const strip = (some) => film.show({ frames: some, count: list.length, w: size.w, h: size.h, colors: palette.colors, land, marks });
  let shown = false; const early = keepFrame || state.all ? undefined : (views) => { field.show({ ...clip, views: [views] }, shown); strip(views); if (!shown) { shown = true; wait(); head(); } };
  for (const [i, s] of need.entries()) if (!await library.view(r, s, { alive, part: early, tick: (n) => { if (alive()) bar((i * list.length + n) / count); } })) return;
  if (!alive()) return;
  bar(); wait(); head(); field.show({ ...clip, views: need.map((s) => r.views[s]) }, keepFrame || shown); strip(r.views[state.side]);
  const used = new Uint8Array(256); for (const s of need) for (const { px } of r.views[s]) for (let i = 0; i < px.length; i++) used[px[i]] = 1; looks.shades(new Set(palette.colors.filter((_, i) => used[i + 1]).map((c) => c.join())).size, palette.only?.length);
}
function restyle() {
  styled++; saver.stop();                             // the look changed halfway: the file would come out of two different halves
  palette = inked(sprites, mine); const changed = mine.paints[inkwell()] ?? []; swatches.original(palette.paints); if (land.only !== palette.only || palette.only) lay();
  library?.close(); library = createLibrary(sprites, state.detail); looks.paints(palette, changed.length > 0); views.show(sprites.views(), palette.colors); show(true); if (chasing.on) chase.start(actors());
}
const chosen = () => { const list = items.filter((i) => picked.has(i.id)); return list.length ? list : [item]; };

/** What belongs to this animal: the saved values where they still fit, otherwise what the list of animals says. */
function ownOf(a, list) {
  const o = state.own[a.id] ?? {}, ids = list.map((i) => i.id);
  return state.own[a.id] = { coat: oneOf(o.coat, a.coats, a.coats[0]), gear: someOf(o.gear, a.gear.map(([m]) => m), a.worn ?? []), head: o.head >= 1 && o.head <= 1.6 ? o.head : a.head, colors: o.colors ?? a.colors, item: oneOf(o.item, ids, a.first), picked: someOf(o.picked, ids, a.set), paints: o.paints && typeof o.paints === 'object' ? o.paints : {} };
}
async function choose(id, change) {
  const me = ++called, next = id === 'own' ? own.animal : ANIMALS.find((a) => a.id === id); picker.show(id); bar(); wait(`Loading ${next.title.toLowerCase()}`);
  const got = await fetched(next); if (me !== called) return;
  animal = next; ({ stage, items } = got); state.animal = id; if (!animal.own) ours = id; mine = ownOf(animal, items); Object.assign(mine, change?.(got)); ({ coat } = mine); picked = new Set(mine.picked); item = items.find((i) => i.id === mine.item);
  sprites = createSprites(stage, animal); steps = got.steps; await stage.coat(coat); if (me !== called) return;
  $('name').textContent = animal.title; if (animal.own) $('face').replaceChildren(lines(CUBE)); else { $('face').replaceChildren(); $('face').style.backgroundImage = `url(faces/${id}.png)`; } $('face').classList.toggle('cube', Boolean(animal.own));
  looks.fill({ animal, dots: FACES.dots[id], coat, look: look(), detail: state.detail }); library?.close(); library = null; field.sleep(chasing.on); $('chase').hidden = !able(); if ($('chase').hidden) chasing(false); restyle();
  moves.fill(items, mine.picked, frames, animal.own); moves.show(item); keep();
}
/** A model is loaded once and stays. */
function fetched(a) { const id = a.own ? 'own' : a.id; if (!ready.has(id)) ready.set(id, load(a).catch((e) => { ready.delete(id); throw e; })); return ready.get(id); }
async function load(a) {
  const coats = a.inside ? {} : Object.fromEntries(a.coats.map((c) => [c, `models/${a.id}-${c}.png`]));
  const [facts, made] = await Promise.all([fetch(`models/${a.id}.json`).then((r) => r.json()), createStage(`models/${a.id}.glb`, { gear: a.gear.map(([m]) => m), worn: a.worn, stand: a.stand, coats })]);
  return { stage: made, steps: createSteps(made, a.paws, facts.clips), items: [...a.chains.map((c) => ({ ...c, loop: false })), ...facts.clips.map((c) => ({ id: c.name, title: spaced(c.name), loop: c.loop, speed: c.speed }))] };
}
const fail = (e) => { console.error(e); wait('Couldn\'t start 3D. Try another browser or turn on hardware acceleration.'); };

// The visitor's own model: the file is read right here, and from then on it lives as one more animal.
const kit = () => ({ stage: own.stage, steps: createSteps(own.stage, own.animal.paws, own.clips), items: own.clips });
async function openFiles(files) {
  const [file] = files; if (files.length === 1 && FILES.test(file.name)) { if (swatches.read(await file.text()) < 2) oops('No colors in this file. Try a .hex file from Lospec.'); return; }
  oops(); picker.close(); if ($('saver').open) $('saver').close(); const before = $('wait').hidden, breath = () => new Promise((ok) => { setTimeout(ok, 30); }), say = (n, all) => { wait(`Opening ${n} of ${all}`); return breath(); }; wait(`Opening ${file.name}`); await breath();
  const { readOwn, Unfit } = await import('./own/index.js');
  try {
    const next = await readOwn(files, own, say), old = own, mark = next.adding ? next.clips.filter((c) => !old.clips.some((k) => k.name === c.name)).map((c) => c.name) : []; own = next; if (!next.adding) delete state.own.own; else if (state.own.own) { state.own.own.picked = [...state.own.own.picked, ...mark]; if (next.fresh) state.own.own.item = next.fresh; }
    ready.set('own', Promise.resolve(kit())); picker.title(own.animal.title); await choose('own'); old?.drop(); if (own.note) oops(own.note);
  } catch (e) { if (before) wait(); if (!(e instanceof Unfit)) console.error(e); oops(e instanceof Unfit ? e.message : 'Couldn\'t draw this model. Try exporting it again as .glb.'); }
}
/** The model was turned or its loop switched: work out the steps, speed and frames again. */
function refit() { const got = kit(); ready.set('own', Promise.resolve(got)); ({ items, steps } = got); $('chase').hidden = !able(); restyle(); }

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'model', nameOf = (a = animal, m = mine) => (a.own ? `${slug(a.title)}_${state.look.size}` : `${a.id}_${m.coat.toLowerCase()}_${state.look.size}`);
/** The same export for any of our animals: its own coat, gear, colors and ticks, the shared size, camera and palette. */
async function sheetOf(a) {
  const got = await fetched(a), m = a === animal ? mine : ownOf(a, got.items), drawn = createSprites(got.stage, a); await got.stage.coat(m.coat); const p = inked(drawn, m), list = got.items.filter((i) => m.picked.includes(i.id));
  return { sprites: drawn, steps: got.steps, items: list.length ? list : [got.items.find((i) => i.id === m.item)], detail: state.detail, sides: FILE_SIDES[state.sides], colors: p.colors, only: p.only, title: a.title, extra: a.extra, geared: m.gear.length > 0, name: nameOf(a, m) };
}

async function saveGif({ tick, alive }) {
  const r = library.reel(item), drawn = await library.view(r, state.side, { alive }); if (!drawn) return null;
  const blob = await gif({ ...r.size, frames: drawn, ms: r.list.map((f) => f.ms), go: goes(r.list, state.side), flat: state.look.view === 'side', loop: item.loop, colors: palette.colors }, land, (n, all) => { tick(n, all); return alive(); }); if (!blob) return null;
  const name = `${nameOf()}_${item.id}_${SIDES[state.side]}.gif`; give(blob, name); return name;
}
const fine = () => { const p = el('p', { class: 'fine' }); if (animal.own) p.append('These frames come from your own model. Use them the way its license allows.'); else p.append('Use the frames in any game, free or paid, no credit needed. Please don\'t resell them or give them away as assets. The animals come from my 3D packs ', ...Object.values(PACKS).flatMap((k, i, all) => [i ? i === all.length - 1 ? ' and ' : ', ' : '', el('a', { href: k.url, target: '_blank', rel: 'noopener' }, k.title)]), '. AI helped with sketches, scripts and text.'); return p; };
/** All our animals go into one archive: not for a GIF and not for the visitor's own model. */
const flock = (kind) => state.herd && kind !== 'gif' && !animal.own, ticked = (a) => { const { picked: list, item: shown } = state.own[a.id] ?? {}; return !Array.isArray(list) ? a.set : list.length ? list : [shown]; };
const crowd = (many) => ({ alone: false, fine: fine(), sum: `${ANIMALS.length} animals, ${many}, a folder for each. Every animal keeps its own coat, colors and ticked animations.`, tip: '', herd: ANIMALS.map((a) => { const list = ticked(a); return { id: a.id, title: a.title, note: list.length > 3 ? `${list.length} animations` : list.map((s) => spaced(s)).join(', ') }; }) });
const saver = createSaver($('saver'), { kind: state.kind, sides: state.sides, flock: ANIMALS.length, on: {
  kind: (k) => { state.kind = k; keep(); }, sides: (n) => { state.sides = n; keep(); }, herd: (all) => { state.herd = all; },
  /** What goes into the file: one sheet row per animation, in the direction shown on the field now. */
  plan(kind) {
    if (flock(kind)) return crowd(`${state.sides} direction${state.sides > 1 ? 's' : ''}`);
    const list = kind === 'gif' ? [item] : chosen(), n = list.reduce((a, i) => a + frames(i), 0), sides = kind === 'gif' ? 1 : state.sides, sheet = groundOf('clear', '#ffffff', { only: palette.only }), one = kind === 'gif' ? `facing ${SIDES[state.side]}` : `${sides} direction${sides > 1 ? 's' : ''}`;
    return { alone: kind === 'gif' || Boolean(animal.own) || ANIMALS.length < 2, fine: fine(), sum: `${list.length} animation${list.length > 1 ? 's' : ''}, ${one}, ${(n * sides).toLocaleString('en')} frames`, size() { const { w, h } = sprites.box(list.flatMap((i) => sprites.frames(i, state.detail)), kind === 'gif' ? EIGHT : FILE_SIDES[state.sides]); return `${w} x ${h} px each`; }, tip: kind !== 'gif' && !picked.size ? 'Tick more animations in the list to save them together.' : '',
      rows: list.map((i) => ({ title: i.title, note: `${frames(i)} frames${sides > 1 ? ` x ${sides}` : ''}`, async load(alive) { const r = library.reel(i), drawn = await library.view(r, state.side, { alive }); return drawn && { frames: drawn, count: r.list.length, w: r.size.w, h: r.size.h, colors: palette.colors, land: sheet }; } })) };
  },
  save: (kind, job) => (kind === 'gif' ? saveGif(job) : flock(kind) ? gatherAll({ kind, name: `animals_${state.look.size}`, list: ANIMALS.map((a) => ({ id: a.id, title: a.title, job: () => sheetOf(a) })), ...job }) : gather({ kind, sprites, steps, items: chosen(), detail: state.detail, sides: FILE_SIDES[state.sides], colors: palette.colors, only: palette.only, title: animal.title, extra: animal.extra, geared: mine.gear.length > 0, name: nameOf(), ...job })),
} });

/** The butterfly chase: the animal runs after a butterfly that the mouse leads. The model needs a walk and a run. */
const cast = () => { const of = (id) => items.find((i) => i.id === id), [stand, walk, run] = (animal.own ? [animal.stand, animal.walk, animal.run] : animal.trip ? [animal.stand, ...animal.trip] : animal.set).map(of); return { stand, walk, run, rest: animal.rest.map(of) }; }, able = () => { const { stand, walk, run } = cast(); return Boolean(stand && walk?.speed > 0 && run?.speed > 0); };
const actors = () => ({ sprites, library, steps, colors: palette.colors, size: state.look.size, flat: state.look.view === 'side', side: state.side, ...cast() });
function chasing(on) {
  if (chasing.on === on) return; chasing.on = on; document.body.classList.toggle('chasing', on); $('chase').setAttribute('aria-pressed', on); $('chase').lastElementChild.textContent = on ? 'Back to the editor' : 'Chase a butterfly'; $('scene').hidden = !on; field.sleep(on); hint();
  if (on) { chase.start(actors()); if (narrow()) window.scrollTo(0, 0); } else chase.stop();
}
chasing.on = false;
function hint() {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  $('hint').textContent = chasing.on ? `Move the butterfly with your ${touch ? 'finger' : 'mouse'}. Keep it close and the animal walks. Pull away and it runs.` : state.turned || state.all ? '' : `Drag left or right to turn. ${touch ? 'Pinch' : 'Scroll'} to zoom.`;
}

const grounds = createGrounds($('grounds'), state.color, (name, color) => { state.ground = name; state.color = color; lay(); }), compass = createCompass($('compass'), { face: (s) => face(s), all: () => face(state.side, !state.all) });
function lay() { const limit = palette?.only ? { only: palette.only, body: busy(palette) } : {}; land = groundOf(state.ground, state.color, limit); field.land(land); views.land(land); film.tint({ land }); chase.land(groundOf(state.ground, state.color, { ...limit, busy: true })); $('stage').classList.toggle('dark', land.dark); grounds.show(state.ground); keep(); }
const whole = (side) => ((Math.round(side) % 8) + 8) % 8, face = (s, all = false) => { state.side = s; state.all = all; compass.show(s, all); hint(); keep(); show(true); };
const play = (on) => { field.play(on); $('play').setAttribute('aria-pressed', on); }, playing = () => $('play').getAttribute('aria-pressed') === 'true';
const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { $('full').hidden = true; }); };
const surprise = () => { chasing(false); state.side = any([7, 7, 6, 1, 2, 0]); state.all = false; compass.show(state.side); play(true); choose(any(ANIMALS).id, ({ items: list }) => { const a = ANIMALS.find((x) => x.id === state.animal); return { coat: any(a.coats), item: any(list.filter((i) => i.id !== a.stand)).id }; }).catch(fail); };

const grip = zoom.grip($('field'), narrow); zoom.grip($('scene'), narrow);
let bench = null; const TILT = 320;
const pose = (side, lean) => field.turn({ ...bench.draw(bench.list[field.frame()], side, lean), go: goes(bench.list, side, lean), flat: lean === undefined ? state.look.view === 'side' : Math.max(0, (PITCH.three - lean) / (PITCH.three - PITCH.side)) });
/** Another camera was pressed: it tilts there smoothly, so you can see what changed. */
async function tilt(was, view) {
  const look0 = styled, me = ++turn, from = PITCH[was], to = PITCH[view];
  if (library && !state.all && !chasing.on && from !== to && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const { list } = library.reel(item); bench = { list, draw: sprites.turntable(list, [from, to]) }; let start = 0;
    for (let k = 0; k < 1 && me === turn;) { const now = await new Promise(requestAnimationFrame); start ||= now; k = Math.min(1, (now - start) / TILT); if (me === turn) pose(state.side, from + (to - from) * (1 - Math.cos(Math.PI * k)) / 2); }
  }
  if (look0 === styled) restyle();
}
createOrbit($('field'), {
  busy: grip.pinching,
  begin() { if (!library || state.all) return null; turn++; const { list } = library.reel(item); bench = { list, draw: sprites.turntable(list) }; return state.side; },
  turn(side) { pose(side); compass.show(whole(side)); },
  done(side) { state.side = whole(side); state.turned = true; hint(); compass.show(state.side); keep(); show(true); },
});
$('play').onclick = () => play(!playing()); $('prev').onclick = () => { play(false); field.step(-1); }; $('next').onclick = () => { play(false); field.step(1); }; $('loop').onclick = () => { item.loop = !item.loop; refit(); moves.count(frames); };
$('far').onclick = () => zoom.step(-1); $('close').onclick = () => zoom.step(1); $('chase').onclick = () => chasing(!chasing.on); $('dice').onclick = surprise; $('open').onclick = intake.ask; $('export').onclick = () => { if (!library) return; chasing(false); picker.close(); saver.open(); };
$('full').onclick = full; $('full').hidden = !document.fullscreenEnabled; document.addEventListener('fullscreenchange', () => $('full').setAttribute('aria-pressed', Boolean(document.fullscreenElement)));
const [, again, shut] = $('oops').children; again.onclick = () => { oops(); intake.ask(); }; shut.onclick = () => oops();
for (const [b, icon] of [...$('tabs').children].map((b) => [b, b.value === 'moves' ? 'play' : 'style'])) { b.prepend(sign(icon)); b.onclick = () => { document.body.dataset.tab = b.value; pressed($('tabs'), b.value); }; } pressed($('tabs'), 'moves');
window.addEventListener('keydown', (e) => {
  if ($('saver').open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input:not([type=checkbox]), textarea') || (e.key === ' ' && e.target.matches('input, button, a'))) return;
  const act = { ' ': () => play(!playing()), ArrowLeft: $('prev').onclick, ArrowRight: $('next').onclick, KeyF: full, '-': $('far').onclick, '+': $('close').onclick, '=': $('close').onclick, Escape: () => { if (picker.open) picker.close(); else chasing(false); } }[e.code === 'KeyF' ? e.code : e.key]; if (act) { e.preventDefault(); act(); }
});
lay(); compass.show(state.side, state.all); hint();
choose(state.animal).catch(fail);
