// Gear as a separate layer: placed over the bare animal, it gives the same drawing as both at once. Pure math.

/** The marked pixels and those next to them: the outline around gear is gear too. */
function around(mask, w, h) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) out[j * w + i] = 1;
  return out;
}
/** dressed - a frame with gear, bare - the same frame without it. Away from the gear the body comes from the dressed frame: otherwise the flicker of a single pixel would end up in the wrong layer. */
export function split(dressed, bare, w, h) {
  const near = around(dressed.gear, w, h), body = new Uint8Array(w * h), gear = new Uint8Array(w * h);
  for (let k = 0; k < body.length; k++) { const full = dressed.px[k], own = bare.px[k]; if (near[k] && full && full !== own) { gear[k] = full; body[k] = own; } else body[k] = full; }
  return { body, gear };
}
