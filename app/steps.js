// When each paw touches the ground. These frames trigger footstep sounds and dust in the game. Computed directly from the model without rendering.
const LIFT = .012;                         // minimum paw travel for a step, as a fraction of the body length
const DOWN = .1, UP = .3;                  // fractions of paw travel - below the first the paw is planted, above the second it is airborne again

/** Whether the paw is planted at each measurement. As the animal moves, a planted paw moves backward relative to the animal at the same speed. This is more reliable than height because a trotting paw swings very close to the ground. */
function standing(spots, speed, dt, loop) {
  const n = spots.length, ys = spots.map((p) => p.y), low = Math.min(...ys), wide = Math.max(...ys) - low, at = (i) => spots[loop ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
  if (speed) return spots.map((p, i) => Math.abs((at(i + 1).mid - at(i - 1).mid) / (2 * dt) + speed) < Math.abs(speed) * .5 && p.y < low + Math.max(wide * .35, .004));
  let down = ys[0] <= low + wide * DOWN; return ys.map((y) => { if (y > low + wide * UP) down = false; else if (y <= low + wide * DOWN) down = true; return down; });
}

/** Intervals when the paw is planted, given as [{ from, long }]. Ignore gaps shorter than gap. In a loop, the end joins the start. */
function spans(down, loop, gap) {
  const n = down.length, turns = loop ? Math.max(0, down.indexOf(false)) : 0, at = (i) => (i + turns) % n, list = [];
  for (let i = 0; i < n; i++) if (down[at(i)]) { const last = list.at(-1); if (last && i - last.end <= gap) last.end = i + 1; else list.push({ start: i, end: i + 1 }); }
  if (loop && list.length > 1 && list[0].start + n - list.at(-1).end <= gap) list[0].start = list.pop().start - n;
  return list.map((r) => ({ from: (at(r.start + n)) % n, long: r.end - r.start }));
}

/** clips: [{ name, loop, speed }], paws: { FL: bone name, … }, aloft - animations in the air or in water, where nothing lands on the ground */
export function createSteps(stage, paws, clips, aloft = []) {
  const names = Object.keys(paws), feet = stage.soles(Object.values(paws)), facts = new Map(clips.map((c) => [c.name, c])), known = new Map();

  /** Paw contacts for one animation as [{ paw, time, at }]. at is the paw position in meters. */
  function contacts(name) {
    if (known.has(name)) return known.get(name);
    if (aloft.includes(name)) return [];
    const { loop, speed = 0 } = facts.get(name), long = stage.poser.long(name), n = Math.max(48, Math.ceil(long * 60)), dt = long / (loop ? n : n - 1), found = [];
    const track = Array.from({ length: n }, (_, i) => { stage.poser.show([[name, dt * i, 1]]); return feet(); });
    names.forEach((paw, p) => {
      if (!track[0][p]) return;
      const spots = track.map((f) => f[p]), ys = spots.map((s) => s.y); if (!speed && Math.max(...ys) - Math.min(...ys) < stage.length() * LIFT) return;
      const runs = spans(standing(spots, speed, dt, loop), loop, speed ? n * .15 : 1), most = Math.max(0, ...runs.map((r) => r.long));
      for (const r of runs) if ((r.from || loop) && r.long < n && r.long > (speed ? most * .5 : 1)) found.push({ paw, time: dt * r.from, at: spots[r.from] });
    });
    found.sort((a, b) => a.time - b.time); known.set(name, found); return found;
  }

  /** For each frame of an animation or sequence, list the paws that touched down in that frame. Use the frame where the paw is already down. */
  function mark(list, loop) {
    const out = list.map(() => []), time = (f) => f.parts.at(-1)[1];
    for (let from = 0; from < list.length;) {
      const name = list[from].clip; let to = from + 1; while (to < list.length && list[to].clip === name && time(list[to]) > time(list[to - 1])) to++;
      const gap = to - from > 1 ? time(list[from + 1]) - time(list[from]) : 1;
      for (const c of contacts(name)) { let k = from; while (k < to && time(list[k]) < c.time - gap * .25) k++; if (k === to) k = loop ? from : to; if (out[k] && !out[k].some((s) => s.paw === c.paw)) out[k].push(c); }
      from = to;
    }
    return out;
  }
  return { mark, contacts };
}
