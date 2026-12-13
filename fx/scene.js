import { mountPlume } from './plume.js';
import { mountTouchSparks } from './gestures.js';
import { mountTrail } from './trail.js';
import { mountEdges } from './gradual.js';
import { mountHearth } from './hearth.js';
import { mountBakery } from './bread.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');

// Each effect has an independent, geometry-preserving CSS fallback.
function attach(id, run) {
  const host = document.getElementById(id);
  const surface = host.querySelector('canvas');
  let dispose;
  function fallback() {
    host.classList.remove('lit');
    if (id === 'hearth') host.classList.add('still');
  }
  function stop() {
    dispose?.();
    dispose = undefined;
  }
  function start() {
    stop();
    host.classList.remove('lit');
    try {
      dispose = run(host);
    } catch (e) {
      fallback();
      console.warn('Memento Food / ' + id, e);
    }
  }
  surface.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    fallback();
  });
  surface.addEventListener('webglcontextrestored', start);
  motion.addEventListener('change', start);
  fine.addEventListener('change', start);
  start();
}

mountEdges();
mountTouchSparks(motion);
attach('hearth', (el) => mountHearth(el, motion.matches, fine.matches));
mountBakery(motion);
mountPlume(motion);
mountTrail(motion,fine);
