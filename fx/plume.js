import { graphics } from './gl.js';

// The red, green and blue channels store density, heat and fine filaments.
const drift = `uniform sampler2D ink;
uniform sampler2D previous;
uniform float time;
uniform float dt;
uniform vec2 pixel;
const vec2 box = vec2(2.2, 2.);
const vec2 origin = vec2(.5, .32);
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q += dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
// A divergence-free part of the velocity, from the analytic derivatives
// of one level of Hermite value noise.
vec2 curl(vec2 p) {
  vec2 i=floor(p), f=fract(p), a=f*f*(3.-2.*f);
  vec2 d=6.*f*(1.-f);
  float l=hash(i),r=hash(i+vec2(1.,0.)),u=hash(i+vec2(0.,1.)),v=hash(i+1.);
  return vec2(d.y*mix(u-l,v-r,a.x),-d.x*mix(r-l,v-u,a.y));
}
void main() {
  vec2 p=(vUv-origin)*box;
  float t=time;
  vec2 maskUV=p/1.5+.5;
  float source=textureLod(ink,maskUV,1.35).a;
  float inner=textureLod(ink,maskUV,3.55).a;
  float aura=textureLod(ink,maskUV,4.92).a;
  float grad=textureLod(ink,maskUV-vec2(0.,.019),2.85).a;
  float feed=.33+.58*noise(vec2(5.2*p.x+.17*t,6.*p.y-.8*t))+.17*sin(11.*p.x+2.55*t);
  float up=max(0.,p.y+.11);
  vec2 c=p-vec2(.058*cos(.72*t),.186*t);
  vec2 flow=.162*curl(c*3.1+vec2(t*.28,.12*t));
  flow+=.089*curl(c*6.8+vec2(32.,-t*.17)+flow*.81);
  flow+=.035*curl(c*16.+flow*1.17+vec2(t*.55,71.));
  float temp=texture(previous,vUv).g;
  vec2 drift=vec2(.048*sin(.83*t-4.*p.y)+.018*cos(t*1.29+5.*p.x)+.051*p.x,
                  .18+.032*sin(t+11.*p.x)+temp*.144);
  flow*=.7+smoothstep(-.2,.7,p.y)*.65;
  vec2 vel=drift+flow;
  vec2 last=vUv-dt*vel/box;
  vec3 old=texture(previous,last).rgb;
  vec2 a=pixel*vec2(.74,0.);
  vec3 neighbours=.25*(texture(previous,last+a).rgb+texture(previous,last-a).rgb+
                       texture(previous,last+a.yx).rgb+texture(previous,last-a.yx).rgb);
  old=mix(old,neighbours,.109);
  // Heat fades well before the cooler veil of smoke disperses.
  vec3 pump=vec3((.9*source+.48*grad+.44*inner+.06*aura)*5.6*feed,
                 (1.21*source+.58*inner+.2*aura)*13.*feed,
                 (.7*grad+.3*source)*7.*(.18+noise(17.*c+vec2(t,0.))));
  vec3 s=old*exp(-dt*vec3(.85+.33*up,3.62,1.37))+dt*pump*(1.-old);
  float gate=(1.-smoothstep(.76,1.09,abs(p.x)))*(1.-smoothstep(1.02,1.33,p.y));
  // Stochastic rounding prevents persistent 8-bit density in the tail.
  s*=mix(.89,1.,gate);
  s+=(hash(gl_FragCoord.xy+fract(t*.731)*137.)-.5)/255.;
  outColor=vec4(clamp(s,0.,1.),1.);
}
`;
const smoke = `uniform sampler2D ink;
uniform sampler2D scene;
uniform float time;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 p=(vUv-vec2(.5,.32))*vec2(2.2,2.);
  vec2 uv=p/1.5+.5;
  float nearInk=textureLod(ink,uv,3.38).a;
  float halo=textureLod(ink,uv,4.65).a;
  vec2 q=p*vec2(8.,6.3)-vec2(.135,1.17)*time;
  float x=noise(q+vec2(.1*time,31.))-.5;
  float y=noise(1.93*q+vec2(4.*x,-.4*time))-.5;
  float z=noise(4.2*q+vec2(y,x)*3.+vec2(.3*time,45.))-.5;
  float dust=noise(q*9.1+4.*vec2(z,y))-.5;
  vec2 shift=vec2(x+.48*y+.19*z, y*.7+z*.32+dust*.09);
  vec2 lookup=vUv+shift*(.017+.017*smoothstep(-.2,.5,p.y));
  vec3 s=texture(scene,lookup).rgb;
  vec2 slope=vec2(dFdx(s.x),dFdy(s.x))/max(length(vec2(dFdx(p.x),dFdy(p.y))),.0005);
  float tangle=clamp(.24*length(slope),0.,1.);
  float air=clamp(.83+.46*x+.43*y+.35*z+.26*dust,.25,1.35);
  float veil=(s.x*.97+s.z*.38)*air;
  float folds=tangle*sqrt(max(0.,veil));
  vec3 smoke=vec3(.354,.234,.164)*(veil*.67+folds*.52);
  float fire=(s.y*(.72+air*.52)+.22*s.z)*(.85+.28*y+.28*z);
  vec3 hot=vec3(.74,.188,.034)*fire+vec3(.36,.245,.063)*fire*fire;
  hot+=vec3(.62,.27,.078)*(nearInk*.63+halo*.22)*(.84+.23*x+.34*y);
  float fade=(1.-smoothstep(.7,1.09,abs(p.x)))*(1.-smoothstep(.8,1.3,p.y))*smoothstep(-.62,-.375,p.y);
  vec3 col=(smoke*.96+hot*.74)*fade;
  // Leave the small white MEMENTO signature clear beneath the brush strokes.
  float signature=smoothstep(-.434,-.39,p.y)*(1.-smoothstep(-.295,-.24,p.y))*smoothstep(-.42,-.3,p.x);
  col*=1.-signature*.68;
  col+=(hash(gl_FragCoord.xy)-.5)/255.;
  outColor=vec4(clamp(col,0.,1.),1.);
}
`;

// Same coordinates for the ink mask, the fluid buffers and the ember paths.
// Y increases upwards, with an extra 0.72 logo widths of headroom.
function simulation(canvas, stencil) {
  const gpu = graphics(canvas);
  if (!gpu) return null;
  const { gl, program, buffer, sample, draw } = gpu;
  const step = program(drift);
  const display = program(smoke);
  const ink = { texture: gl.createTexture() };
  const g = gl.TEXTURE_2D;
  gl.bindTexture(g, ink.texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(g, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stencil);
  gl.texParameteri(g, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(g, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(g, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(g, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(g);
  const w = 330, h = 300;
  const pair = [buffer(w,h),buffer(w,h)];
  let time = 3, frames = 0;
  return (dt) => {
    // The first still fades into live smoke after the strokes have warmed up.
    const count = frames < 15 ? 2 : 1;
    const delta = count === 2 ? .04 : dt;
    for (let i=0; i<count; i++) {
      time += delta;
      const u = step(pair[1]);
      sample(u.ink,ink);
      sample(u.previous,pair[0],1);
      gl.uniform1f(u.time,time);
      gl.uniform1f(u.dt,delta);
      gl.uniform2f(u.pixel,1/w,1/h);
      draw();
      pair.reverse();
    }
    const v = display();
    sample(v.ink,ink);
    sample(v.scene,pair[0],1);
    gl.uniform1f(v.time,time);
    draw();
    return ++frames >= 12;
  };
}

function origins(stencil) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.drawImage(stencil,0,0);
  const data = ctx.getImageData(0,0,512,512).data;
  const list = [];
  for (let y=3; y<344; y+=2) {
    for (let x=2; x<510; x+=2) {
      const i = (y*512+x)*4+3;
      if (data[i]>125 && data[i-512*8]<70)
        list.push([(x/512-.5)*1.5,(.5-y/512)*1.5]);
    }
  }
  return list;
}
function sparkField(canvas, stencil) {
  const ctx = canvas.getContext('2d');
  const start = origins(stencil);
  if (!ctx || !start.length) return () => {};
  const rand = Math.random, tau = Math.PI*2;
  const sprite = document.createElement('canvas');
  sprite.width=sprite.height=40;
  const b = sprite.getContext('2d');
  const g = b.createRadialGradient(20,20,0,20,20,20);
  g.addColorStop(0,'#ffffdd');
  g.addColorStop(.095,'#ffec94');
  g.addColorStop(.19,'#ff8722e0');
  g.addColorStop(.39,'#ff4a0b64');
  g.addColorStop(1,'#ff390000');
  b.fillStyle=g;
  b.fillRect(0,0,40,40);
  function seed(initial) {
    const [x,y] = start[Math.floor(rand()*start.length)];
    return {
      x,y, age: initial ? rand() : 0, life:1.15+1.86*rand(),
      vx:x*.65 + (rand()-.5)*.51, vy:.23+rand()*.45, phase:rand()*tau,
      flicker:8+rand()*12, size:.0075+rand()**2*.018, twist:rand()*.094+.025
    };
  }
  const motes = Array.from({length:48}, () => seed(true));
  return (dt,t) => {
    const w=canvas.width, h=canvas.height;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for (let i=0; i<motes.length; i++) {
      let m = motes[i];
      m.age += dt/m.life;
      if (m.age>=1) m = motes[i] = seed(false);
      const u=m.age, a=u*(1.55-.55*u);
      const sway=u*7.7+m.phase;
      const x=m.x+m.vx*a + m.twist*(Math.sin(sway)-Math.sin(m.phase))*a;
      const y=m.y+m.vy*u*(1.32-.32*u);
      const r=w*m.size*(1-.42*u);
      const bright=.83+.17*Math.sin(t*m.flicker+m.phase);
      ctx.globalAlpha=Math.min(1,12*u)*Math.pow(1-u,.67)*bright;
      ctx.setTransform(1,0,0,1,w*(.5+x/2.2),h*(.68-y/2));
      ctx.rotate(Math.atan2(m.vx+m.twist*5*u*Math.cos(sway),m.vy));
      ctx.drawImage(sprite,-r*.44,-r*.72,r*.88,r*1.44);
    }
    ctx.resetTransform();
    ctx.globalAlpha=1;
  };
}

export function mountPlume(motion) {
  const host=document.getElementById('plume');
  const hero=document.getElementById('hero-title');
  const stencil=host.querySelector('#heat-source');
  const surface=host.querySelector('.vapour');
  const particles=host.querySelector('.sparks');
  const loop=host.querySelector('video');
  let onscreen=false, active=false, ready=false, raf=0, last=0, time=0;
  let live, sparks, loopUnavailable=false;
  // The hero has a fixed 11:10 ratio. Only its CSS box needs to resize.
  // Leave the active vapour frame and sparks intact through orientation changes.
  function sizeOnce() {
    const w = Math.min(880, Math.max(528, Math.round(host.clientWidth * Math.min(devicePixelRatio,1.6))));
    for (const canvas of [surface,particles]) {
      canvas.width = w;
      canvas.height = Math.round(w / 1.1);
    }
  }
  function useLoop() {
    if (!active || loopUnavailable) return;
    if (!loop.src) loop.src=loop.dataset.src;
    loop.muted=true;
    loop.play().catch(() => {
      if (active && loop.paused) delete host.dataset.render;
    });
  }
  loop.addEventListener('playing', () => {
    if (active && !live) host.dataset.render='loop';
  });
  loop.addEventListener('error', () => {
    loopUnavailable=true;
    delete host.dataset.render;
  });
  function tick(now) {
    raf=0;
    if (!active) return;
    raf=requestAnimationFrame(tick);
    if (last && now-last<31) return;
    const dt=last ? Math.min(.055,(now-last)*.001) : 1/30;
    time+=dt;
    last=now;
    if (live && live(dt) && host.dataset.render!=='live') host.dataset.render='live';
    sparks?.(dt,time);
  }
  function update() {
    const run=onscreen && ready && !document.hidden && !motion.matches &&
      !document.querySelector('dialog[open]');
    if (active===run) return;
    active=run;
    if (!active) {
      cancelAnimationFrame(raf);
      raf=last=0;
      loop.pause();
      if (motion.matches) {
        delete host.dataset.render;
        particles.getContext('2d')?.clearRect(0,0,particles.width,particles.height);
      }
      return;
    }
    if (live===undefined) {
      sizeOnce();
      try { live=simulation(surface,stencil); }
      catch { live=null; }
      try { sparks=sparkField(particles,stencil); }
      catch { sparks=null; }
    }
    if (!live) useLoop();
    raf=requestAnimationFrame(tick);
  }
  surface.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    delete host.dataset.render;
    live=null;
    useLoop();
  });
  const visibility=new IntersectionObserver(([entry]) => {
    onscreen=entry.isIntersecting;
    update();
  });
  visibility.observe(hero);
  const dialogs=new MutationObserver(update);
  document.querySelectorAll('dialog').forEach(el => dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
  motion.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
  function start() {
    ready=true;
    if (!stencil.naturalWidth) live=null;
    update();
  }
  if (stencil.complete) start();
  else {
    stencil.addEventListener('load',start,{once:true});
    stencil.addEventListener('error',start,{once:true});
  }
}

