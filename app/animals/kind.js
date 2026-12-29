// What the animals have in common: paws, usual animations, a short way to write scenes.
export const PAWS = { FL: 'Paw.L', FR: 'Paw.R', HL: 'Toes.L', HR: 'Toes.R' }, HOOVES = { FL: 'Hoof.L', FR: 'Hoof.R', HL: 'HindHoof.L', HR: 'HindHoof.R' }, CLAWS = { L: 'Toes.L', R: 'Toes.R' };
const CALM = ['Idle', 'Rest', 'Sleep', 'SitIdle', 'CoilIdle', 'AlertIdle', 'StandIdle', 'ClimbIdle', 'Bask', 'Sun', 'Spread', 'Hunker', 'CurlIdle', 'Soar', 'Glide', 'Hang', 'HangSleep', 'KneelIdle', 'BristleIdle', 'HideIdle', 'SwimIdle', 'Float', 'PlayDead', 'Drift'];
export const ALOFT = ['Swim', 'SwimIdle', 'SwimFast', 'Float', 'Dabble', 'Dive', 'Surface', 'DeathRoll', 'TakeOffWater', 'LandWater', 'Fly', 'Hover', 'Glide', 'Soar', 'SoarBank', 'FlyHit', 'HangTail'];
export const SIT = ['SitDown', 'SitIdle', 'SitUp'], GRAZE = ['GrazeIn', 'Graze', 'GrazeOut'], EAT = ['EatIn', 'Eat', 'EatOut'];
/** What water or earth hides: under(.4, 'Swim Dabble') - in these animations everything below .4 m is cut off; two heights are for the start and the end. A negative height lifts the animal: it hangs or is held above the ground. */
export const under = (from, names, to = from) => Object.fromEntries(names.split(' ').map((n) => [n, [from, to]]));
/** A scene: animations in order, separated by spaces, Walk*3 means three times. */
export const scene = (id, title, line) => ({ id, title, steps: line.split(' ').map((s) => { const [name, times] = s.split('*'); return [name, Number(times ?? 1)]; }) });
/**
 * An animal on the list. coats - its coats, the first is shown right away; inside - they are inside the model; paws - the paw bones.
 * set - stance, walk and run: they are ticked for the file from the start; first - what plays on opening; trip - walk and run for the butterfly chase if they differ; rest - what it does after catching up: starts, keeps doing, finishes.
 * face - the animation for the portrait, whole - a full-body portrait at this size; eye - a bright, brown (warm) or dark eye; gaze - how many times larger the eyes are than usual (the owl); head - how many times larger the head is; calm - animations that need only sparse frames; aloft - animations in the air or in water, they have no footsteps; beats - how many equal strokes a loop holds, { Fly: 12 }: one of them is taken, see app/sequence.js; cut - what is hidden by water or earth, see under; home - the background it is first shown on, if not the usual one.
 * colors - how many base colors if the usual six are not enough. gear - removable parts, worn - what is on from the start, extra - what they are called if they are not gear.
 */
export const beast = (pack, a) => ({ pack, paws: PAWS, face: 'Idle', rest: SIT, eye: 'dark', head: 1.2, gear: [], stand: 'Idle', set: ['Idle', 'Walk', 'Run'], first: a.set?.[1] ?? 'Walk', calm: CALM, aloft: ALOFT, ...a });
