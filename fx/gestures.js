/* One edge-anchored expansion for both the live fire and its WebP fallback.
   The only animated coordinate is the perpendicular scale of each bank. */
export function gestures(fire, motion) {
  const mobile = matchMedia('(max-width:760px), (max-width:1023px) and (max-height:600px)');
  const player = document.getElementById('player');
  const probe = fire.querySelector('i');
  const hero = document.getElementById('home');
  let rest = 0, extent = 1, frame = 0, last;
  function scaleFire() {
    frame = 0;
    const t = player.open ? 1 : Math.max(0, Math.min(1, scrollY / extent));
    const spread = 1 - t * t * (3 - 2 * t);
    if (spread === last) return;
    last = fire.spread = spread;
    fire.style.setProperty('--extent', (rest + (1 - rest) * spread).toFixed(5));
  }
  function measure() {
    const size = mobile.matches ? fire.clientHeight : fire.clientWidth;
    if (!size) return;
    rest = Math.min(.76, 2 * probe.getBoundingClientRect().width / size);
    extent = Math.max(1, hero.offsetHeight * .90);
    last = undefined;
    scaleFire();
  }
  const obs = new ResizeObserver(measure);
  for (const el of [fire, probe, hero]) obs.observe(el);
  new MutationObserver(measure).observe(player, { attributes: true, attributeFilter: ['open'] });
  mobile.addEventListener('change', measure);
  window.addEventListener('pageshow', measure);
  window.addEventListener('scroll', () => {
    if (!frame && !(last === 0 && scrollY >= extent)) frame = requestAnimationFrame(scaleFire);
  }, {passive: true});
  measure();

  // Short, independently cooling embers. Passive listeners leave native scroll, taps and swipes intact.
  let alive = 0, lastMove = 0, lastWake = 0;
  const rand = (a,b) => a + Math.random() * (b-a);
  function spark(parent,x,y,theta,r,trail) {
    if (alive >= 32) return;
    const el = document.createElement('i');
    el.className = 'ember-grain';
    el.setAttribute('aria-hidden','true');
    const k = rand(.66,1.31);
    const dx = Math.cos(theta) * r;
    const dy = Math.sin(theta) * r - (trail ? 9 : 18);
    const fall = rand(6,16);
    el.style.cssText = 'left:'+x+'px;top:'+y+'px';
    parent.appendChild(el);
    alive++;
    const render = (d,sy,size,gain,alpha) => ({
      transform:'translate3d('+dx*d+'px,'+(dy*d+sy)+'px,0) rotate('+theta+'rad) scale('+size*k+','+gain*k+')',
      opacity: alpha
    });
    const anim = el.animate([
      { ...render(.05,0,.4,.45,0), offset:0 },
      { ...render(.32,0,1.17,1,.97), offset:.14 },
      { ...render(.77,fall*.27,.59,.79,.79), offset:.52 },
      { ...render(1,fall,.14,.22,0), offset:1 }
    ], { duration:rand(340,620),delay:rand(0,38),fill:'both',easing:'ease-out' });
    anim.oncancel = anim.onfinish = () => { el.remove(); alive--; };
  }
  function burst(e,trail) {
    if (motion.matches || e.pointerType !== 'touch' || !e.isPrimary || !Element.prototype.animate) return;
    if (e.target.closest?.('input,textarea,select')) return;
    const now = performance.now();
    if (trail && now - lastMove < 78) return;
    lastMove = now;
    const n = trail ? 2 : 9;
    const parent = e.target.closest?.('dialog[open]') || document.body;
    const turn = rand(0,Math.PI);
    for (let i=0; i<n; i++) {
      const theta = turn + Math.PI * 2 * (i+Math.random()*.54) / n;
      spark(parent,e.clientX,e.clientY,theta,trail ? rand(12,26) : rand(22,59),trail);
    }
  }
  document.addEventListener('pointerdown', e => burst(e,false), {passive:true,capture:true});
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') { burst(e,true); return; }
    // A compact amber afterglow for devices without float textures or WebGL.
    if (motion.matches || e.pointerType!=='mouse' || mobile.matches || e.buttons ||
        (fire.classList.contains('lit') && !fire.classList.contains('no-wake')) ||
        e.target.closest?.('dialog.sheet') || !Element.prototype.animate) return;
    const now = performance.now();
    if (now - lastWake < 37) return;
    lastWake = now;
    const light = document.createElement('span');
    light.className = 'wake-echo';
    light.style.left = e.clientX+'px';
    light.style.top = e.clientY+'px';
    fire.appendChild(light);
    const anim = light.animate([
      {opacity:.78,transform:'translate(-50%,-50%) scale(.66)'},
      {opacity:.29,transform:'translate(-50%,-59%) scale(.92)',offset:.38},
      {opacity:0,transform:'translate(-50%,-75%) scale(1.07)'}
    ],{duration:450,easing:'ease-out'});
    anim.onfinish = anim.oncancel = () => light.remove();
  }, {passive:true,capture:true});
}
