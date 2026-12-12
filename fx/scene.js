import { mountOrb } from './orb.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');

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

// One persistent viewport layer. It follows the player into the dialog top layer.
// Pre-baked soft cores keep the particles light on phones and wide displays.
const canvas = document.getElementById('sparks');
const ctx = canvas.getContext('2d');
if (ctx) {
  const colors = ['#f69a41', '#ffd391', '#fff1c8'];
  const sprites = colors.map((color) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 36;
    const c = sprite.getContext('2d');
    const g = c.createRadialGradient(18, 18, 0, 18, 18, 18);
    g.addColorStop(0, color);
    g.addColorStop(0.15, color + 'ed');
    g.addColorStop(0.28, color + '94');
    g.addColorStop(0.5, color + '28');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(0, 0, 36, 36);
    return sprite;
  });
  let width,
    height,
    points = [],
    raf = 0,
    last = 0;
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    const scale = Math.min(1.45, devicePixelRatio, 2700 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.min(540, Math.max(76, Math.round((width * height) / 5800)));
    for (let i = points.length; i < count; i++) {
      const depth = Math.random();
      points.push({
        x: Math.random(),
        y: Math.random(),
        phase: 6.28 * Math.random(),
        size: 3.2 + 6.2 * depth ** 2,
        speed: 4 + depth * 12,
        alpha: 0.32 + 0.5 * depth,
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
      });
    }
    points.length = count;
    last = 0;
    wake();
  }
  function paint(now) {
    raf = 0;
    if (document.hidden || !width) return;
    if (!last || now - last >= 31 || motion.matches) {
      last = now;
      const t = motion.matches ? 0 : now * 0.001;
      ctx.clearRect(0, 0, width, height);
      for (const p of points) {
        const x = p.x * width + Math.sin(0.42 * t + p.phase) * 11;
        const y = (1 - ((p.y + (t * p.speed) / (height + 12)) % 1)) * (height + 12) - 6;
        ctx.globalAlpha = p.alpha * (0.7 + 0.28 * Math.cos(p.phase + t * 0.95));
        ctx.drawImage(p.sprite, x - p.size / 2, y - p.size / 2, p.size, p.size);
      }
    }
    if (!motion.matches) wake();
  }
  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(paint);
  }
  new ResizeObserver(size).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  motion.addEventListener('change', wake);
  size();
}
