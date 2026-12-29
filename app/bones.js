// What a bone is, by its name: leg, eye, lid, head, left or right. Every program has its own names: Paw.L, LeftFoot, thigh_l, Bip01 R Calf. If a bone isn't recognized, the animal just goes without these details.
export const EYE = /^(eye|pupil|iris)/i, LID = /^(lid|eyelid)/i, LEG = /arm|hand|paw|hoof|thigh|shin|hock|toe|leg|foot|calf|knee/i, HEAD = /(^|[^a-z])head([^a-z]|$)|[a-z]Head$/i, FOOT = /foot|paw|hoof|ankle/i, TOE = /toe/i;
/** -1 is left, 1 is right, 0 is not stated. */
export function sideOf(name) {
  if (/left/i.test(name)) return -1; if (/right/i.test(name)) return 1;
  const s = name.match(/(?:^|[^a-z])([lr])(?:[^a-z]|$)/i)?.[1] ?? name.match(/[a-z0-9]([LR])(?:[^a-z]|$)/)?.[1] ?? name.match(/([lr])$/i)?.[1];
  return s ? (/l/i.test(s) ? -1 : 1) : 0;
}
