// The list of our animals. The core (stage, sprites, pixels, sequence) knows nothing about it: it is given any model. animals/kind.js says what the fields mean.
import { FOREST } from './animals/forest.js';
/** The packs the animals come from: they are listed in this order. */
export const PACKS = {
  forest: { title: 'Forest', name: 'Forest Animals', url: 'https://istep94.itch.io/forest-animals' },
};
export const ANIMALS = [...FOREST];
