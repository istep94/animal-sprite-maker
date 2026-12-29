// Turning the animal by hand: drag sideways and it turns smoothly, let go and it settles on the nearest of the eight directions. Dragging up or down changes nothing: the camera is a file setting, and only buttons change it.
const STEP = 60;      // screen pixels per direction
/** begin() - the direction to start from, or null if there is nothing to turn. turn(side) - draw at this angle, called every screen frame. done(side) - let go. busy() - a pinch is going on. */
export function createOrbit(canvas, { begin, turn, done, busy }) {
  let hand = null, from = null;
  const angle = () => from - (hand.x - hand.x0) / STEP;
  function frame() { if (from === null) return; turn(angle()); requestAnimationFrame(frame); }
  function drop() { const at = from === null ? null : angle(); hand = from = null; canvas.classList.remove('held'); if (at !== null) done(at); }
  canvas.addEventListener('pointerdown', (e) => { if (e.button || hand) return; hand = { id: e.pointerId, x0: e.clientX, x: e.clientX }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (hand?.id !== e.pointerId) return; if (busy()) { drop(); return; }
    hand.x = e.clientX; if (from !== null || Math.abs(hand.x - hand.x0) < 4) return;
    from = begin(); if (from === null) { hand = null; return; } canvas.classList.add('held'); frame();
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => { if (hand?.id === e.pointerId) drop(); });
}
