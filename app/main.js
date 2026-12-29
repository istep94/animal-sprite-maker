// The app: what is chosen and what of it to show. sprites.js makes the frames, export.js makes the files, picker, moves, looks, film and saver draw the panels.
import { ANIMALS, PACKS } from './animals.js';
import { createStage } from './stage.js';
import { createSprites, PITCH } from './sprites.js';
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
import { createCard, createTip } from './tips.js';
import { createMoves, MOVE_GROUPS } from './moves.js';
import { createLooks, OPTIONS, TOLD } from './looks.js';
import { createHistory } from './history.js';
import { born, DETAIL, LOOK, touched } from './fresh.js';
import { createSaver, KINDS } from './saver.js';
import { sign } from './icons.js';
import { createViews } from './views.js';
import { createGrounds, createTurner, GROUND_NAMES } from './bars.js';
import { el, hex, KEY, pressed, rgb, TOUCH } from './controls.js';
import { isColor, oneOf, recall, remember, someOf } from './memory.js';
import { FACES } from './faces/index.js';
import { createJob } from './job.js';
import { spaced } from './groups.js';

const $ = (id) => document.getElementById(id), rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize), small = window.matchMedia($('phone').media);
const any = (list) => list[Math.floor(Math.random() * list.length)], EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];

// What the visitor chose. Shared things are in state, those of each animal in state.own[animal]: coat, gear, head, animation, ticks and colors. The visitor's own model is not remembered: the file stays with them.
const kept = recall(), was = kept.look ?? {};
const state = { animal: oneOf(kept.animal, ANIMALS.map((a) => a.id), ANIMALS[0].id), detail: oneOf(kept.detail, OPTIONS.detail, DETAIL), side: oneOf(kept.side, EIGHT, 7), all: kept.all === true, sides: oneOf(kept.sides, [1, 4, 8], 8), what: 'picked', kind: oneOf(kept.kind, Object.keys(KINDS), 'godot'), ground: oneOf(kept.ground, GROUND_NAMES, 'grass'), dry: oneOf(kept.dry, GROUND_NAMES, null), wet: oneOf(kept.wet, GROUND_NAMES, null), color: isColor(kept.color) ? kept.color : '#5b6ee1', more: typeof kept.more === 'boolean' ? kept.more : undefined, opened: kept.opened === true, folded: new Set(someOf(kept.folded, MOVE_GROUPS, [])), zoom: kept.zoom > 0 && kept.zoom < 20 ? kept.zoom : 1, own: kept.own && typeof kept.own === 'object' ? kept.own : {}, swatch: someOf(kept.swatch, { includes: isColor }, []),
  look: { size: oneOf(was.size, OPTIONS.size, LOOK.size), view: oneOf(was.view, OPTIONS.view, LOOK.view), eyes: oneOf(was.eyes, OPTIONS.eyes, LOOK.eyes), colors: Math.min(10, Math.max(2, Math.round(was.colors) || LOOK.colors)), line: was.line !== false, shadow: was.shadow !== false, dither: was.dither === true, palette: oneOf(was.palette, PALETTE_NAMES, LOOK.palette) } };
let styled = 0;                             // how many times the look has changed: it tells when a camera tilt is no longer needed
let animal, mine, stage, sprites, steps, palette, library, items, item, coat, picked, own = null, land = null, ours = state.animal, turn = 0, called = 0;
const ready = new Map(), only = () => colorsOf(state.look.palette, state.swatch.map(rgb)), look = (m = mine) => ({ ...state.look, only: only(), gear: m.gear, head: m.head, ...(m.colors && { colors: m.colors }) }), keep = () => { if (mine) { looks.changed(touched(animal, state, mine)); const n = Math.max(1, picked.size); $('many').textContent = n; $('many').nextElementSibling.textContent = n > 1 ? ' animations' : ' animation'; } const { own: ownOnes, what, ...rest } = state, { own: _, ...animals } = ownOnes; remember({ ...rest, folded: [...state.folded], animal: ours, own: animals }); measure(); };
const wait = (text) => { if (!text) $('stage').classList.remove('empty'); $('wait').hidden = !text; $('wait').textContent = text ?? ''; }, bar = (done) => { $('film').classList.toggle('busy', done !== undefined); $('film').style.setProperty('--done', done ?? 0); };
const oops = (text) => { $('oops').hidden = !text; $('oops').firstChild.textContent = text ?? ''; };

const free = () => { const air = .75 * rem(), { clientWidth: w, clientHeight: h } = $('stage'); return { x: 0, y: air, w, h: h - 2 * air }; };
const zoom = createZoom(state.zoom, { onchange: (n) => { state.zoom = n; field.redraw(); keep(); }, onedge: (least, most) => { $('far').disabled = least; $('close').disabled = most; } });
const field = createField($('field'), $('real').firstElementChild, { free, zoom, onframe: (k) => film.at(k) });
const film = createFilm($('strip'), (k) => { play(false); field.seek(k); });
const chase = createChase($('scene'), { free, zoom });
const intake = createIntake($('file'), $('drop'), openFiles), tip = createTip($('model')), card = createCard($('open'), intake.ask);
const picker = createPicker($('picker'), $('model'), { animals: ANIMALS, packs: PACKS, pick: (id) => go(id).catch(fail), own: () => go('own').catch(fail), file: intake.ask });
const moves = createMoves($('moves'), { folded: state.folded, onfold: keep, onpick: (i) => { item = i; mine.item = i.id; chasing(false); moves.show(i); show(); keep(); }, ontick: (set) => { const other = items.filter((i) => set.has(i.id) !== mine.picked.includes(i.id)), [one] = other; if (one) change(`${other.length > 1 ? `${other.length} animations` : one.title} ${set.has(one.id) ? 'added' : 'removed'}`, () => { picked = set; mine.picked = [...set]; keep(); }); }, onadd: () => intake.ask() });
const views = createViews(OPTIONS.view);
const swatches = createSwatches({ pick: (name, title) => change(`${title} palette`, () => limited(name)), mine: (list) => change('your palette', () => { state.swatch = list.map(hex); limited(OWN); }, 'swatch') }); swatches.set(state.look.palette, state.swatch.map(rgb));
/** Another palette: animals, ground and shadows all come from it. */
function limited(name) { state.look.palette = name; if (palette) restyle(); keep(); }
const looks = createLooks($('look'), views.pictures, swatches, {
  coat: (v) => change(TOLD.coat(v), async () => { coat = mine.coat = v; keep(); await stage.coat(v); restyle(); }),
  look: (key, v) => change(TOLD[key](v), () => { const was = state.look.view; if (key in state.look && !(key === 'colors' && mine.colors)) state.look[key] = v; else mine[key] = v; keep(); if (key === 'view') tilt(was, v); else restyle(); }),
  detail: (v) => change(TOLD.detail(v), () => { state.detail = v; keep(); library.close(); library = createLibrary(sprites, v); moves.count(frames); show(); }),
  paint: (i, c) => change('new color', () => { const from = i === 'eye' ? 'eye' : palette.fresh[i], list = mine.paints[inkwell()] ??= [], same = list.find((p) => String(p.from) === String(from)); if (same) same.to = c; else list.push({ from, to: c }); if (palette.only) palette.pins[i] = c; else if (i === 'eye') palette.iris = c; else palette.paints[i] = c; const { colors } = mix(palette); if (palette.only) { looks.paints(palette, true); lay(); } looks.painted(true); field.colors(colors); film.tint({ colors }); chase.colors(colors); views.tint(colors); keep(); }, `paint ${i}`),
  more: (open) => { state.more = open; keep(); },
  reset: () => change('colors reset', () => { delete mine.paints[inkwell()]; keep(); restyle(); }),
  renew: () => change('reset', () => dress({ detail: DETAIL, swatch: state.swatch, look: { ...LOOK }, mine: { ...born(animal), item: mine.item, picked: mine.picked } })),
  spin: () => { own.spin(); refit(); }, tip: () => { own.tip(); refit(); },
});

// Undo: every change of the look, the ticks or the animal puts a copy of how it was into the history.
const history = createHistory((undone, redone) => { for (const [b, label, word, key] of [[$('undo'), undone, 'undo', 'Z'], [$('redo'), redone, 'redo', 'Y']]) { b.disabled = !label; b.title = label ? `${word[0].toUpperCase()}${word.slice(1)}: ${label} (${KEY}${key})` : `Nothing to ${word} yet`; } }); history.clear();
const copy = () => structuredClone({ animal: state.animal, side: state.side, all: state.all, detail: state.detail, swatch: state.swatch, look: state.look, mine });
/** act - the change itself; what it does later, after waiting, doesn't count. */
function change(label, act, key) { const was = copy(); act(); if (JSON.stringify(was) !== JSON.stringify(copy())) history.add(label, was, { key }); }
/** Another animal, chosen or random. */
async function go(id, next, label, was = copy()) { if (await choose(id, next)) if (next || was.animal !== id) history.add(label ?? animal.title, was, { whole: true }); }
/** Dress the animal on the screen in another look. */
async function dress(next) {
  const me = ++called, view = state.look.view; Object.assign(state, { detail: next.detail, swatch: next.swatch, look: next.look }); mine = state.own[state.animal] = next.mine; ({ coat } = mine); picked = new Set(mine.picked); picker.show(state.animal); swatches.set(state.look.palette, state.swatch.map(rgb)); keep();
  await stage.coat(coat); if (me !== called) return;
  looks.fill({ animal, dots: FACES.dots[state.animal], coat, look: look(), detail: state.detail, more: state.more }); moves.tick(mine.picked); moves.count(frames); if (view === state.look.view) restyle(); else tilt(view, state.look.view);
}
/** Go to a step of the history. The animation on the screen stays, unless the step had changed it. */
async function back(step) {
  if (!step) return; const { was, whole } = step; if (!whole && was.animal === state.animal) { was.mine.item = mine.item; await dress(was); return; }
  Object.assign(state, { detail: was.detail, swatch: was.swatch, look: was.look, side: was.side, all: was.all }); state.own[was.animal] = was.mine; swatches.set(state.look.palette, state.swatch.map(rgb)); turner.show(state.side, state.all); await choose(was.animal);
}
const undo = () => back(history.undo(copy())).catch(fail), redo = () => back(history.redo(copy())).catch(fail);
window.addEventListener('change', () => history.seal());      // the color picker or a text field was closed: the next change is a new step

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
  const head = () => { $('clip').textContent = item.title; $('facts').textContent = `${list.length} frame${list.length === 1 ? '' : 's'}${item.speed ? `, moves ${sprites.pace(item.speed)} px/s` : ''}`; $('steps').hidden = !marks.some((m) => m?.length); $('loop').hidden = !animal.own || item.still; $('loop').setAttribute('aria-pressed', item.loop); };
  const strip = (some) => film.show({ frames: some, count: list.length, w: size.w, h: size.h, colors: palette.colors, land, marks });
  let shown = false; const early = keepFrame || state.all ? undefined : (views) => { field.show({ ...clip, views: [views] }, shown); strip(views); if (!shown) { shown = true; wait(); head(); } };
  for (const [i, s] of need.entries()) if (!await library.view(r, s, { alive, part: early, tick: (n) => { if (alive()) bar((i * list.length + n) / count); } })) return;
  if (!alive()) return;
  bar(); wait(); head(); field.show({ ...clip, views: need.map((s) => r.views[s]) }, keepFrame || shown); strip(r.views[state.side]);
  const used = new Uint8Array(256); for (const s of need) for (const { px } of r.views[s]) for (let i = 0; i < px.length; i++) used[px[i]] = 1; measure(); looks.shades(new Set(palette.colors.filter((_, i) => used[i + 1]).map((c) => c.join())).size, palette.only?.length);
}
function restyle() {
  styled++; saver.stop();                             // the look changed halfway: the file would come out of two different halves
  palette = inked(sprites, mine); const changed = mine.paints[inkwell()] ?? []; swatches.original(palette.paints); if (land.only !== palette.only || palette.only) lay();
  library?.close(); library = createLibrary(sprites, state.detail); looks.paints(palette, changed.length > 0); views.show(sprites.views(), palette.colors); show(true); if (chasing.on) chase.start(actors());
}
/** What belongs to this animal: the saved values where they still fit, otherwise what the list of animals says. */
function ownOf(a, list) {
  const o = state.own[a.id] ?? {}, ids = list.map((i) => i.id), first = born(a);
  return state.own[a.id] = { coat: oneOf(o.coat, a.coats, first.coat), gear: someOf(o.gear, a.gear.map(([m]) => m), first.gear), head: o.head >= 1 && o.head <= 1.6 ? o.head : first.head, colors: o.colors ?? first.colors, item: oneOf(o.item, ids, a.first), picked: someOf(o.picked, ids, a.set), paints: o.paints && typeof o.paints === 'object' ? o.paints : first.paints };
}
/** next(what was loaded) - what to change in the animal's own settings right away. Returns true when it is on the screen, false if another one was chosen meanwhile. */
async function choose(id, next) {
  const me = ++called, a = id === 'own' ? own.animal : ANIMALS.find((x) => x.id === id); picker.show(id); bar(); wait(`Loading ${a.title.toLowerCase()}`);
  const got = await fetched(a); if (me !== called) return false;
  animal = a; ({ stage, items } = got); state.animal = id; if (!animal.own) ours = id; mine = ownOf(animal, items); Object.assign(mine, next?.(got)); ({ coat } = mine); picked = new Set(mine.picked); item = items.find((i) => i.id === mine.item);
  sprites = createSprites(stage, animal); steps = got.steps; await stage.coat(coat); if (me !== called) return false;
  $('name').textContent = animal.title; if (animal.own) $('face').replaceChildren(lines(CUBE)); else { $('face').replaceChildren(); $('face').style.backgroundImage = `url(faces/${id}.png)`; } $('face').classList.toggle('cube', Boolean(animal.own));
  looks.fill({ animal, dots: FACES.dots[id], coat, look: look(), detail: state.detail, more: state.more }); library?.close(); library = null; field.sleep(chasing.on); $('chase').hidden = !able(); if ($('chase').hidden) chasing(false); restyle(); flood();
  moves.fill(items, mine.picked, frames, animal.own); moves.show(item); keep(); return true;
}
/** A fish comes with water under it, and the next animal gets the previous background back. A background picked by hand in between stays. */
function flood() {
  const { home } = animal, was = state.ground; if (home && !state.dry) { state.dry = was; state.ground = home; } else if (!home && state.dry) { if (was === state.wet) state.ground = state.dry; state.dry = null; }
  state.wet = home ?? null; if (state.ground !== was) lay();
}
/** A model is loaded once and stays. */
function fetched(a) { const id = a.own ? 'own' : a.id; if (!ready.has(id)) ready.set(id, load(a).catch((e) => { ready.delete(id); throw e; })); return ready.get(id); }
async function load(a) {
  const coats = a.inside ? {} : Object.fromEntries(a.coats.map((c) => [c, `models/${a.id}-${c}.png`]));
  const [facts, made] = await Promise.all([fetch(`models/${a.id}.json`).then((r) => r.json()), createStage(`models/${a.id}.glb`, { gear: a.gear.map(([m]) => m), worn: a.worn, stand: a.stand, beats: a.beats, cut: a.cut, coats })]);
  return { stage: made, steps: createSteps(made, a.paws, facts.clips, a.aloft), items: [...a.chains.map((c) => ({ ...c, loop: false })), ...facts.clips.map((c) => ({ id: c.name, title: spaced(c.name), loop: c.loop, speed: c.speed }))] };
}
const fail = (e) => { console.error(e); wait('Couldn\'t start 3D. Try another browser or turn on hardware acceleration.'); };

// The visitor's own model: the file is read right here, and from then on it lives as one more animal.
const kit = () => ({ stage: own.stage, steps: createSteps(own.stage, own.animal.paws, own.clips), items: own.clips });
async function openFiles(files) {
  const [file] = files; if (files.length === 1 && FILES.test(file.name)) { if (swatches.read(await file.text()) < 2) oops('No colors in this file. Try a .hex file from Lospec.'); return; }
  oops(); picker.close(); card.close(); tip.close(); if ($('saver').open) $('saver').close(); const before = $('wait').hidden, breath = () => new Promise((ok) => { setTimeout(ok, 30); }), say = (n, all) => { wait(`Opening ${n} of ${all}`); return breath(); }; wait(`Opening ${file.name}`); await breath();
  const { readOwn, Unfit } = await import('./own/index.js');
  try {
    const next = await readOwn(files, own, say), old = own, mark = next.adding ? next.clips.filter((c) => !old.clips.some((k) => k.name === c.name)).map((c) => c.name) : []; own = next; if (!next.adding) delete state.own.own; else if (state.own.own) { state.own.own.picked = [...state.own.own.picked, ...mark]; if (next.fresh) state.own.own.item = next.fresh; }
    ready.set('own', Promise.resolve(kit())); picker.title(own.animal.title); state.opened = true; await choose('own'); if (!next.adding) history.clear(); old?.drop(); if (own.note) oops(own.note);
  } catch (e) { if (before) wait(); if (!(e instanceof Unfit)) console.error(e); oops(e instanceof Unfit ? e.message : 'Couldn\'t draw this model. Export it again as .glb and open that file.'); }
}
/** The model was turned or its loop switched: work out the steps, speed and frames again. */
function refit() { const got = kit(); ready.set('own', Promise.resolve(got)); ({ items, steps } = got); $('chase').hidden = !able(); restyle(); }

const job = createJob(() => ({ state, animal, mine, items, item, picked, sprites, steps, library, palette, land }), { fetched, ownOf, inked, frames, goes });
let answered = null;                       // what was saved last: Ctrl S saves it again
const saver = createSaver($('saver'), { plan: job.plan, size: job.size, save: async (watch) => { const name = await job.save(watch); if (name) answered = state.what; return name; }, pick: (question, answer) => { state[question] = answer; keep(); } });
/** Under the size buttons: how big a frame of the next file will be. */
let measured = 0;
async function measure() { const me = ++measured, alive = () => me === measured && library; await new Promise((ok) => { setTimeout(ok, 80); }); const size = alive() && await job.size(alive, picked.size ? 'picked' : 'shown'); if (size && alive()) looks.frame(size); }
/** again - save at once with the last answers. Otherwise the window starts from what is ticked. */
const deliver = (again) => { if (!library || $('saver').open) return; chasing(false); picker.close(); state.what = again && answered ? answered : picked.size ? 'picked' : 'shown'; saver.open(again && answered); };

/** The butterfly chase: the animal runs after a butterfly that the mouse leads. The model needs a walk and a run. */
const cast = () => { const of = (id) => items.find((i) => i.id === id), [stand, walk, run] = (animal.own ? [animal.stand, animal.walk, animal.run] : animal.trip ? [animal.stand, ...animal.trip] : animal.set).map(of); return { stand, walk, run, rest: animal.rest.map(of) }; }, able = () => { const { stand, walk, run } = cast(); return Boolean(stand && walk?.speed > 0 && run?.speed > 0); };
const actors = () => ({ sprites, library, steps, colors: palette.colors, size: state.look.size, flat: state.look.view === 'side', side: state.side, ...cast() });
function chasing(on) {
  if (chasing.on === on) return; chasing.on = on; document.body.classList.toggle('chasing', on); $('chase').setAttribute('aria-pressed', on); $('chase').setAttribute('aria-label', on ? 'Back to the editor' : 'Chase a butterfly'); grounds.close(); $('scene').hidden = !on; field.sleep(on); hint();
  if (on) chase.start(actors()); else chase.stop();
}
chasing.on = false;
function hint() {
  $('hint').textContent = chasing.on ? `Move the butterfly with your ${TOUCH ? 'finger' : 'mouse'}. Keep it close and the animal walks. Pull away and it runs.` : '';
}

const grounds = createGrounds($('grounds'), $('ground'), state.color, (name, color) => { state.ground = name; state.color = color; lay(); }), turner = createTurner($('turn'), $('every'), { turn: (by) => face(whole(state.side + by)), all: () => face(state.side, !state.all) });
function lay() { const limit = palette?.only ? { only: palette.only, body: busy(palette) } : {}; land = groundOf(state.ground, state.color, limit); field.land(land); views.land(land); film.tint({ land }); chase.land(groundOf(state.ground, state.color, { ...limit, busy: true })); $('stage').classList.toggle('dark', land.dark); grounds.show(state.ground); keep(); }
const whole = (side) => ((Math.round(side) % 8) + 8) % 8, face = (s, all = false) => { state.side = s; state.all = all; turner.show(s, all); $('stage').classList.toggle('eight', all); keep(); show(true); };
const play = (on) => { field.play(on); $('play').setAttribute('aria-pressed', on); }, playing = () => $('play').getAttribute('aria-pressed') === 'true';
const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { $('full').hidden = true; }); };
const surprise = () => { const was = copy(); chasing(false); state.side = any([7, 7, 6, 1, 2, 0]); state.all = false; turner.show(state.side); $('stage').classList.remove('eight'); play(true); go(any(ANIMALS).id, ({ items: list }) => { const a = ANIMALS.find((x) => x.id === state.animal); return { coat: any(a.coats), item: any(list.filter((i) => i.id !== a.stand)).id }; }, 'random animal', was).catch(fail); };

const grip = zoom.grip($('field')); zoom.grip($('scene'));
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
  turn(side) { pose(side); turner.show(whole(side)); },
  done(side) { state.side = whole(side); turner.show(state.side); keep(); show(true); },
});
$('field').addEventListener('click', (e) => { if (state.all && library) face(field.at(e.clientX, e.clientY)); });
$('play').onclick = () => play(!playing()); $('prev').onclick = () => { play(false); field.step(-1); }; $('next').onclick = () => { play(false); field.step(1); }; $('loop').onclick = () => { item.loop = !item.loop; refit(); moves.count(frames); };
$('far').onclick = () => zoom.step(-1); $('close').onclick = () => zoom.step(1); $('chase').onclick = () => chasing(!chasing.on); $('dice').onclick = surprise; $('undo').onclick = undo; $('redo').onclick = redo; $('open').onclick = () => (state.opened ? intake.ask() : card.toggle()); $('export').onclick = () => deliver();
$('full').onclick = full; $('full').hidden = !document.fullscreenEnabled; document.addEventListener('fullscreenchange', () => $('full').setAttribute('aria-pressed', Boolean(document.fullscreenElement)));
const [, again, shut] = $('oops').children; again.onclick = () => { oops(); intake.ask(); }; shut.onclick = () => oops();
/** On a phone Play goes to the bar under the picture, and Save next to the tabs. */
function settle() { if (small.matches) { $('view').prepend($('play')); $('tabs').append($('export')); } else { $('prev').after($('play')); $('open').after($('export')); } }
for (const [b, icon] of [...$('tabs').children].map((b) => [b, b.value === 'moves' ? 'play' : 'style'])) { b.prepend(sign(icon)); b.onclick = () => { document.body.dataset.tab = b.value; pressed($('tabs'), b.value); }; } pressed($('tabs'), 'moves'); settle(); small.addEventListener('change', settle);
const find = $('moves').querySelector('input[type=search]'), finding = () => document.body.classList.toggle('finding', small.matches && document.activeElement === find); find.addEventListener('focus', finding); find.addEventListener('blur', () => setTimeout(finding, 300));      // the pause lets the tap land on the row it was meant for
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyS') { e.preventDefault(); deliver(true); return; }
  const typed = e.target.matches('input:not([type=checkbox], [type=range], [type=color]), textarea'), turn = (e.ctrlKey || e.metaKey) && !e.altKey && !typed && !$('saver').open && { KeyZ: e.shiftKey ? redo : undo, KeyY: redo }[e.code]; if (turn) { e.preventDefault(); turn(); return; }
  if ($('saver').open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input:not([type=checkbox]), textarea') || (e.key === ' ' && e.target.matches('input, button, a'))) return;
  const act = { ' ': () => play(!playing()), ArrowLeft: $('prev').onclick, ArrowRight: $('next').onclick, KeyF: full, KeyQ: $('left').onclick, KeyE: $('right').onclick, '-': $('far').onclick, '+': $('close').onclick, '=': $('close').onclick, Escape: () => { grounds.close(); if (picker.open) picker.close(); else chasing(false); } }[/^Key[FQE]$/.test(e.code) ? e.code : e.key]; if (act) { e.preventDefault(); act(); }
});
lay(); turner.show(state.side, state.all); $('stage').classList.toggle('eight', state.all); hint();
choose(state.animal).then(() => { if (!Object.keys(kept).length && !picker.open && !$('saver').open) tip.open(); }).catch(fail);      // nothing was kept: this is the first visit
