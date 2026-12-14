export function mountTouchSparks(motion) {
  // Short, independently cooling embers. Passive listeners leave native scroll, taps and swipes intact.
  let alive = 0, lastMove = 0;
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
    if (e.target.closest?.('input,textarea,select,.sheet')) return;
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
  document.addEventListener('pointermove', e => burst(e,true), {passive:true,capture:true});
}
