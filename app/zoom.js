// Zoom in and out with the wheel, pinch gestures, buttons or keys. Each sprite pixel always spans a whole number of screen pixels so all pixels stay the same width.
/** near is the zoom factor the user chose relative to the default. onchange(near) reports a new choice. onedge(cannot zoom out, cannot zoom in) reports which limits have been reached. */
export function createZoom(near, { onchange, onedge }) {
  let base = 1, most = 1, z = 1, edge = '';
  const step = (by) => { const to = Math.max(1, Math.min(most, z + by * Math.max(1, Math.round(z * .15)))); if (to !== z) { z = to; near = to / base; onchange(near); } };
  return {
    /** Screen pixels per sprite pixel. usual is the recommended initial scale and limit is the maximum scale. */
    of(usual, limit) {
      most = Math.max(1, Math.floor(limit)); base = Math.max(1, Math.min(most, Math.round(usual))); z = Math.max(1, Math.min(most, Math.round(base * near)));
      const now = `${z <= 1} ${z >= most}`; if (now !== edge) { edge = now; onedge(z <= 1, z >= most); } return z;
    },
    step,
    /** Handle wheel and pinch gestures on the canvas. When scrolls() is true, leave the wheel alone so it can scroll the page. */
    grip(canvas, scrolls) {
      const fingers = new Map(); let rolled = 0, gap = 0;
      const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      canvas.addEventListener('wheel', (e) => { if (scrolls() && !e.ctrlKey) return; e.preventDefault(); rolled += e.deltaY * (e.deltaMode ? 33 : 1) * (e.ctrlKey ? 5 : 1); if (Math.abs(rolled) >= 60) { step(-Math.sign(rolled)); rolled = 0; } }, { passive: false });
      canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) gap = apart(); });
      canvas.addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size !== 2) return; const now = apart(), by = now / gap; if (by > 1.16 || by < .86) { step(by > 1 ? 1 : -1); gap = now; } });
      for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => fingers.delete(e.pointerId));
      return { pinching: () => fingers.size > 1 };
    },
  };
}
