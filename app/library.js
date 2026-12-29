// Ready frames of the chosen animal in the chosen look: what has been shot is not shot again. When the settings change, make a new one.
export function createLibrary(sprites, detail) {
  const reels = new Map(), ALL = [0, 1, 2, 3, 4, 5, 6, 7], queue = []; let now = null, closed = false;
  /** The whole animation: poses, one frame size for all directions, so the animal doesn't jump when it turns, and the directions that are ready. */
  function reel(item) {
    if (!reels.has(item.id)) { const list = sprites.frames(item, detail); reels.set(item.id, { item, list, size: sprites.box(list, ALL), views: [] }); }
    return reels.get(item.id);
  }
  /** A direction of an animation; null - stopped halfway. options - as in sprites.draw. */
  async function view(r, side, options = {}) { return r.views[side] ??= await sprites.draw(r.list, side, r.size, { loop: r.item.loop, ...options }) ?? undefined; }
  /** The same without waiting: what is ready comes at once, the rest is queued and empty for now. first - needed right now, ahead of everything. */
  function ask(item, side, first) {
    const r = reel(item), same = (q) => q?.r === r && q.side === side; if (r.views[side]) return r.views[side];
    if (!same(now)) { const at = queue.findIndex(same); if (first && at) { if (at > 0) queue.splice(at, 1); queue.unshift({ r, side }); } else if (at < 0) queue.push({ r, side }); }
    work(); return null;
  }
  async function work() { if (now) return; while (queue.length && !closed) { now = queue.shift(); await view(now.r, now.side, { alive: () => !closed }); await new Promise((ok) => { setTimeout(ok); }); } now = null; }
  return { reel, view, ask, close() { closed = true; } };
}
