import { mountOrb } from './orb.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');
const hero = document.getElementById('home');

// Each effect has an independent, geometry-preserving CSS fallback.
function attach(id, run) {
  const host = document.getElementById(id);
  const surface = host.querySelector('canvas');
  let dispose;
  function start() {
    dispose?.();
    host.classList.remove('lit');
    try {
      dispose = run(host);
    } catch (e) {
      console.warn('Memento Food / ' + id, e);
    }
  }
  surface.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    host.classList.remove('lit');
  });
  surface.addEventListener('webglcontextrestored', start);
  motion.addEventListener('change', start);
  fine.addEventListener('change', start);
  start();
}

attach('orb', (el) => mountOrb(el, motion.matches));

let loaded = false;
async function loadEther() {
  if (loaded || !fine.matches || motion.matches) return;
  loaded = true;
  try {
    const { mountEther } = await import('./ether.js');
    attach('ether', (el) => {
      if (!motion.matches && fine.matches) return mountEther(el);
      el.querySelector('canvas').width = 1;
    });
  } catch (e) {
    console.warn('Memento Food / hover', e);
  }
}
fine.addEventListener('change', loadEther);
motion.addEventListener('change', loadEther);
if (window.requestIdleCallback) requestIdleCallback(loadEther, { timeout: 850 });
else requestAnimationFrame(loadEther);

// A few slow, warm sparks give the ring depth without a full-page animation.
const canvas = document.getElementById('sparks');
const ctx = canvas.getContext('2d');
if (ctx) {
  let width,
    height,
    points,
    raf = 0,
    visible = true,
    start = performance.now();
  function size() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const scale = Math.min(1.5, devicePixelRatio);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    points = Array.from({ length: Math.min(135, Math.round(width / 10)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.4 + Math.random() ** 3 * 1.5,
      speed: 5 + Math.random() * 12,
      a: Math.random() * Math.PI * 2,
    }));
    wake();
  }
  function draw(now) {
    raf = 0;
    if (document.hidden || !visible) return;
    const t = motion.matches ? 0 : (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);
    for (const p of points) {
      const x = p.x + Math.sin(0.36 * t + p.a) * 13,
        y = (((p.y - t * p.speed) % height) + height) % height;
      const dist = Math.hypot(x - width / 2, y - height * 0.47) / Math.min(width, height);
      if (dist < 0.23) continue;
      ctx.fillStyle = p.r > 1.3 ? '#ff8b38' : '#ffc17b';
      ctx.globalAlpha = (0.28 + 0.21 * Math.sin(p.a + t)) * (1 - Math.min(1, Math.abs(y / height - 0.5) * 1.84));
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!motion.matches) wake();
  }
  function wake() {
    if (visible && !raf && !document.hidden) raf = requestAnimationFrame(draw);
  }
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(hero);
  motion.addEventListener('change', wake);
  document.addEventListener('visibilitychange', wake);
  size();
}
