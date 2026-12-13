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
  document.addEventListener('pointermove', e => burst(e,true), {passive:true,capture:true});
}


// For hardware without float render targets, use a small cooling trail.
// Stop drawing as soon as the last ember has gone out.
export function mountCursorFallback(motion,fine) {
  const host=document.getElementById('hearth');
  const canvas=document.createElement('canvas');
  canvas.className='cursor-heat';
  let ctx, raf=0, x0, y0, stamp=0, trail=[];
  const enabled=()=>!motion.matches && fine.matches &&
      (!host.classList.contains('lit') || host.classList.contains('no-wake'));
  function clear() {
    x0=undefined;
    trail=[];
    if (raf) cancelAnimationFrame(raf);
    raf=0;
    ctx?.clearRect(0,0,canvas.width,canvas.height);
  }
  function frame(t) {
    raf=0;
    if (!enabled()) { clear(); return; }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    trail=trail.filter(p=>t-p.t<720);
    for (const p of trail) {
      const age=Math.max(0,(t-p.t)/720);
      const x=p.x+Math.sin(7*age+p.seed)*age*13, y=p.y-age*age*31;
      const r=18+age*17;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,age<.13 ? '#fff1aa' : age<.35 ? '#ff9524' : '#ce350d');
      g.addColorStop(.22,age<.27 ? '#ff9d36b3' : '#ff500985');
      g.addColorStop(.6,'#ef380940');
      g.addColorStop(1,'#e02a0500');
      ctx.fillStyle=g;
      ctx.globalAlpha=.38*(1-age)**1.85;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    if (trail.length) raf=requestAnimationFrame(frame);
  }
  function move(e) {
    if (e.pointerType!=='mouse' || !enabled() || e.buttons) return;
    if (!ctx) {
      ctx=canvas.getContext('2d');
      if (!ctx) return;
      host.append(canvas);
    }
    if (canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth; canvas.height=innerHeight;
      clear();
    }
    const x=e.clientX, y=e.clientY, t=performance.now();
    const d=Math.hypot(x-x0,y-y0);
    if (d<2) return;
    if (t-stamp<120 && d<Math.min(460,innerWidth*.45)) {
      const n=Math.ceil(d/5);
      for (let i=1;i<=n;i++) {
        const f=i/n;
        trail.push({x:x0+f*(x-x0),y:y0+f*(y-y0),t,seed:.017*(x+y)});
      }
      if (trail.length>240) trail.splice(0,trail.length-240);
    }
    stamp=t; x0=x; y0=y;
    if (!raf && trail.length) raf=requestAnimationFrame(frame);
  }
  window.addEventListener('pointermove',move,{passive:true});
  document.documentElement.addEventListener('pointerleave',clear);
  document.addEventListener('visibilitychange',clear);
  motion.addEventListener('change',clear);
  fine.addEventListener('change',clear);
}
