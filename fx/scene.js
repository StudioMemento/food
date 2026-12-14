import { mountPlume } from './plume.js';
import { mountTouchSparks } from './gestures.js';
import { mountTrail } from './trail.js';
import { mountEdges } from './gradual.js';
import { mountHearth } from './hearth.js';
import { mountBakery } from './bread.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');

mountEdges();
mountTouchSparks(motion);
mountHearth(document.getElementById('hearth'), motion);
mountBakery(motion);
mountPlume(motion);
mountTrail(motion, fine);
