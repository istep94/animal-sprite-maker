// Forest Animals: the coats are inside the models.
import { beast, scene } from './kind.js';
const forest = (a) => beast('forest', { inside: true, ...a });
export const FOREST = [
  forest({ id: 'wolf', title: 'Wolf', face: 'SitIdle', eye: 'bright', gear: [['Wolf_Collar', 'Collar'], ['Wolf_SpikedCollar', 'Spikes'], ['Wolf_Harness', 'Harness']], coats: ['Timber', 'Black', 'Arctic', 'Rust', 'Ash'], chains: [scene('Patrol', 'Track, sit, howl, lie down', 'Track*3 SitDown HowlSit SitUp LieDown Rest')] }),
];
