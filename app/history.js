// Undo and redo. It doesn't know what is inside a step: it keeps copies in order and says what each button would bring back.
const DEEP = 200;
/** ontell(label of the change undo takes back, label of the change redo repeats): undefined when there is none. */
export function createHistory(ontell) {
  let past = [], future = [], open = null;
  const tell = () => ontell(past.at(-1)?.label, future.at(-1)?.label);
  const move = (from, to, now) => { const step = from.pop(); if (!step) return null; open = null; to.push({ ...step, was: now }); tell(); return step; };
  return {
    /** was - a copy from before the change. key - changes in a row with the same key are one step until seal(): a color dragged in the browser's picker. whole - the step also changed the animal or the animation on screen. */
    add(label, was, { key = null, whole = false } = {}) { if (!key || key !== open) { past.push({ label, was, whole }); if (past.length > DEEP) past.shift(); } open = key; future = []; tell(); },
    seal() { open = null; },
    /** now - a copy of how things are. Returns the step to go back to, or null. */
    undo: (now) => move(past, future, now), redo: (now) => move(future, past, now),
    clear() { past = []; future = []; open = null; tell(); },
  };
}
