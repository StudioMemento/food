import { mountHaze } from './haze.js';
import { mountPlume } from './plume.js';
import { mountTouchSparks } from './gestures.js';
import { mountTrail } from './trail.js';
import { mountEdges } from './gradual.js';
import { mountHearth } from './hearth.js';
import { mountBakery } from './bread.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');

const phone = matchMedia('(max-width:760px), (max-width:1023px) and (max-height:600px)');
function attach(id, run) {
  const host = document.getElementById(id);
  const surface = host.querySelector('canvas');
  let dispose;
  function fallback() {
    host.classList.remove('lit');
    if (phone.matches) dispose = mountHaze(host, motion.matches, true);
    else host.classList.add('still');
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
  phone.addEventListener('change', start);
  start();
}

mountEdges();
mountTouchSparks(motion);
attach('hearth', (el) => phone.matches ? mountHaze(el, motion.matches) : mountHearth(el, motion.matches, fine.matches));
mountBakery(motion);
mountPlume(motion);
mountTrail(motion,fine);
