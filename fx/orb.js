// Memento Food · smoke halo. Gesture response adapted from React Bits Orb,
// David Haz, 2026 (fx/LICENSE.md). The material is shared with the side fires.
import { graphics } from './gl.js';
import { flame } from './flame.js';

const material = `
${flame}
uniform float time;
uniform vec2 touch;
uniform float proximity;

void main() {
  vec2 p=vUv-.5;
  float r=length(p);
  if(r<.165||r>.5){outColor=vec4(0.);return;}
  vec2 n=p/max(r,.0001);
  float t=time;
  float influence=proximity*bell(distance(p,touch)/.153);
  vec2 drift=rotateBy(.13*t)*p;
  // Fold a layer of rising vapour around a slow tangential current.
  vec2 plume=rotateBy((r-.32)*1.75)*drift;
  vec3 f=convection(plume*6.6+vec2(4.3,1.9),t*1.03);
  vec2 warped=plume+vec2(f.x,f.z)*.044;
  float fringe=mist(warped*19.8+vec2(3.21+.047*t, .15*t)+1.55*f.y);
  float smoke=mist(p*7.04+vec2(f.z,f.y)*1.86+vec2(1.63,-.26*t));
  float billow=2.*(smoke-.5);
  float fluting=filament(f.z+.285*f.y);
  float fold=filament(fringe-.5+.30*f.z);
  // A soft broken shell of embers. No geometric stroke in the base pass.
  float radius=.335+.006*sin(4.*drift.y+t*.45)+.012*influence;
  float rise=.50+.5*n.y;
  float x=r-radius;
  float v=x+.100*f.x+.046*f.z+.012*billow;
  float u=x+.048*f.x-.084*f.y+.038*(fringe-.5);
  float w=x+.13*f.x-.075*f.z+.064*(fringe-.5);
  float lane=bell(v/.032);
  float curls=bell(u/.021)*(.33+.89*fold);
  float whorl=bell(w/.05)*(.27+.91*fluting);
  float streak=bell((v+.012*(fringe-.5))/.0065)*(.24+.78*fluting);
  vec2 spin=rotateBy(.26*t)*n;
  float sun=pow(abs(dot(spin,vec2(.842,.539))),4.);
  float light= .47+.26*sun+.20*(fringe-.5)+.22*billow+.23*influence;
  float body=lane*(.22+.58*fluting+.23*fold)+.52*curls+.60*whorl+.27*streak;
  float fuel=body*light;
  float bloom=bell((x+.05*f.x)/.071)*(.45+.44*sun);
  float cloud=bell((v+.035*f.y-.018*rise)/(.062+.037*rise));
  float plumeMask=smoothstep(.15,.83,smoke+f.y*.35);
  vec3 ashes=mix(vec3(.29,.103,.054),vec3(.385,.235,.145),rise);
  vec3 lightOut=temperature(fuel)+vec3(.25,.06,.008)*bloom;
  lightOut+=cloud*ashes*plumeMask*(.45+.84*fold+.67*fluting);
  lightOut*=smoothstep(.166,.26,r)*(1.-smoothstep(.422,.497,r));
  outColor=emitLight(lightOut);
}`;

export function mountOrb(host, reduce) {
  const canvas = host.querySelector('canvas');
  const gpu = graphics(canvas);
  if (!gpu) return;
  const { gl, program, draw } = gpu;
  const paint = program(material);
  const target = [0, 0],
    tip = [0, 0];
  let raf = 0,
    stamp = 0,
    clock = 2.7,
    strength = 0,
    aim = 0,
    visible = true;
  const wake = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  function frame(now) {
    raf = 0;
    if (!visible || gl.isContextLost() || document.hidden) return;
    if (!reduce) wake();
    if (stamp && now - stamp < 22) return;
    const dt = stamp ? Math.min(0.066, (now - stamp) * 0.001) : 0;
    stamp = now;
    clock += dt;
    const ease = 1 - Math.exp(-dt * 11);
    strength += (aim - strength) * ease;
    for (let i = 0; i < 2; i++) tip[i] += (target[i] - tip[i]) * ease;
    const u = paint();
    gl.uniform1f(u.time, clock);
    gl.uniform2f(u.touch, tip[0], tip[1]);
    gl.uniform1f(u.proximity, strength);
    draw();
    gpu.showWhenReady(host);
  }
  function resize() {
    const width = host.clientWidth;
    if (!width) return;
    const pixelWidth = Math.min(980, Math.round(width * Math.min(devicePixelRatio || 1, 1.8)));
    if (canvas.width !== pixelWidth || canvas.height !== pixelWidth)
      canvas.width = canvas.height = pixelWidth;
    stamp = 0;
    wake();
  }
  function move(e) {
    if (reduce || !visible || e.pointerType !== 'mouse') return;
    const b = host.getBoundingClientRect();
    target[0] = (e.clientX - b.left) / b.width - 0.5;
    target[1] = 0.5 - (e.clientY - b.top) / b.height;
    aim = Math.hypot(...target) < 0.485 ? 1 : 0;
  }
  function leave() {
    aim = 0;
  }
  function change() {
    cancelAnimationFrame(raf);
    raf = 0;
    stamp = 0;
    if (!document.hidden && visible) wake();
    else leave();
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    change();
  });
  visibility.observe(host);
  document.addEventListener('visibilitychange', change);
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  resize();
  return () => {
    cancelAnimationFrame(raf);
    sizes.disconnect();
    visibility.disconnect();
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', change);
    gpu.dispose();
  };
}
