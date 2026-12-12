import { flame } from './flame.js';
import { graphics } from './gl.js';
import { field } from './field.js';
import { createSplash } from './splash.js';

const compose = `
uniform sampler2D past;
uniform sampler2D future;
uniform sampler2D pigment;
uniform vec2 size;
uniform float edge;
uniform float progress;
uniform float time;
uniform float activity;
${flame}
vec3 atlas(vec2 uv) {return mix(texture(past,uv).rgb,texture(future,uv).rgb,progress);}
vec3 hearth(float x,float y,float side){
  float t=time;
  // Shape the plume in physical pixels. A portrait screen shows a taller
  // window on the fire instead of stretching the plume to screen height.
  float span=edge*size.x;
  float unit=min(size.y,span*mix(3.35,4.35,smoothstep(.78,1.3,size.x/size.y)));
  float portrait=1.-smoothstep(.72,1.15,size.x/size.y);
  float fuelY=mix(mix(.345,.44,side),mix(.416,.496,side),portrait);
  float drift=.04*sin(.59*t+side*2.35);
  float z=(y-fuelY)*size.y/unit-drift;
  float aspect=min(span/unit,.70);
  float localY=z+mix(.345,.44,side)+drift;
  vec2 p=vec2(x*aspect,localY);
  vec2 wind=vec2(7.7*side,.0);
  vec2 uv=vec2(mix(x*.48,1.-x*.48,side),clamp(localY,0.,1.));
  vec3 streams=atlas(uv);
  // Warp several layers in the rising hot air. Each bank has an independent phase.
  vec2 q=vec2(p.x*6.,p.y*4.65-t*.135)+wind;
  float v=mist(q+vec2(1.6,2.4));
  float d=mist(q*1.63+vec2(2.4*v,-.104*t));
  float turn=(v-.5)*.8+(d-.5)*.51+.052*(streams.b-.3);
  float dust=mist(vec2(12.,8.)*p+vec2(turn*5.,-t*.43)+wind+2.7*d);
  float curl=(dust-.50)*.29+turn;
  vec2 coord=uv+vec2((.5-side)*curl*.45,(dust-.5)*.09);
  vec3 f=atlas(clamp(coord,.001,.999));
  float pillar=f.r*1.5;
  float bloom=smoothstep(.19,.85,pillar);
  float smoke=smoothstep(.08,.98,.14+f.g*.64+f.b*.25+dust*.42);
  float ridge=1.-abs(2.*dust-1.);
  float tendril=pow(max(0.,ridge),8.)*.50+pow(max(0.,d),3.)*1.83;
  float width=mix(.18,.34,smoothstep(-.1,.4,z));
  float ribbon=bell((x-.10-.59*curl-.26*turn)/width);
  float rim=bell((x-.10-curl*.66)/.039);
  float core=bell(x/.11)*bell(z/.124);
  float body=bell(x/.38)*bell(z/.255);
  float lift=bell((z-.113)/.36);
  float envelope=(1.-smoothstep(.48,1.,x))*(.21+.79*smoothstep(-.08,.24,y))*(1.-smoothstep(.76,1.12,y));
  envelope*=1.-smoothstep(.52,.92,abs(z-.11));
  float source=.23+.8*smoke+.32*pillar+.42*bloom;
  float flames=lift*(ribbon*(.14+.7*tendril)+rim*.20)*(1.-smoothstep(.31,.72,x));
  float heat=(.58*core+.32*body+.48*flames)*source;
  float haze=lift*bell((x-curl*.64)/.61)*smoke*(.23+.55*tendril);
  vec3 lit=temperature(heat);
  vec3 ash=mix(vec3(.30,.16,.108),vec3(.35,.25,.19),smoothstep(.07,.45,z));
  vec3 color=lit+ash*haze;
  return clamp(color,0.,1.)*envelope;
}

// The splat is just fuel. Warped advection, shadow pockets and filament
// emission give the wake the same surface as the fires in the gutters.
vec3 wake(vec2 uv) {
  float fuel=texture(pigment,uv).r;
  if(fuel<.00028)return vec3(0.);
  float t=time;
  float unit=clamp(min(size.x,size.y),460.,1250.);
  vec2 p=(uv-.5)*size/unit;
  vec3 f=convection(p*12.7,t*2.);
  vec2 flow=vec2(f.x+.32*f.z,f.y+.47*f.z);
  vec2 off=(unit/size)*(.066*flow);
  float density=texture(pigment,uv+off).r;
  float smoke=1.-exp(-3.2*fuel);
  float veil=1.-exp(-5.4*density);
  float ridge=filament(f.z+.38*f.y+.09*f.x);
  float flame=filament(.64*f.x+f.y+.27*f.z+.02);
  float cloud=smoothstep(-.27,.23,f.z+.59*f.y);
  float core=.10+.31*cloud+.6*ridge+.33*flame;
  float heat=veil*core*(.65+.35*smoothstep(.002,.042,fuel));
  vec3 hot=temperature(heat)*.64;
  vec3 ash=vec3(.29,.145,.081)*(.22+.68*cloud+.35*ridge);
  return (hot+ash*smoke)*smoothstep(.00028,.008,fuel);
}
void main() {
  float dist=min(vUv.x,1.-vUv.x);
  float x=dist/edge;
  vec3 light=vec3(0.);
  if(x<1.)light=hearth(x,vUv.y,step(.5,vUv.x));
  if(activity>.5) light+=wake(vUv);
  outColor=emitLight(light);
}`;

export function mountHearth(host, reduce, fine) {
  const canvas = host.querySelector('canvas'),
    probe = host.querySelector('i');
  const gpu = graphics(canvas);
  if (!gpu) {
    host.classList.add('still');
    return;
  }
  const { gl, program, buffer, draw, sample } = gpu;
  const bake = program(field),
    paint = program(compose);
  const fields = [buffer(88, 112), buffer(88, 112)];
  let splash,
    raf = 0,
    stamp = 0,
    clock = 1.55,
    next = -1,
    edge,
    width,
    height,
    lastAspect = 0;
  const interval = 0.18;
  function refresh(target, t) {
    const u = bake(target);
    gl.uniform1f(u.clockTime, t);
    draw();
  }
  function frame(now) {
    raf = 0;
    if (document.hidden || gl.isContextLost()) return;
    if (!reduce) raf = requestAnimationFrame(frame);
    const delta = stamp ? (now - stamp) * 0.001 : 0;
    if (!reduce && stamp && delta < (fine ? 0.022 : 0.032)) return;
    stamp = now;
    const dt = Math.min(0.066, delta);
    clock += dt;
    if (next < 0) {
      refresh(fields[0], clock);
      next = clock + interval;
      refresh(fields[1], next);
    } else if (clock >= next) {
      fields.reverse();
      next += interval;
      refresh(fields[1], next);
    }
    const ink = splash?.step(now, dt);
    const u = paint();
    sample(u.past, fields[0]);
    sample(u.future, fields[1], 1);
    sample(u.pigment, ink || fields[0], 2);
    gl.uniform1f(u.activity, ink ? 1 : 0);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.progress, Math.max(0, 1 - (next - clock) / interval));
    gl.uniform1f(u.edge, edge);
    gl.uniform2f(u.size, width, height);
    if (ink) draw();
    else {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      const px = Math.ceil(canvas.width * edge);
      gl.scissor(0, 0, px, canvas.height);
      draw();
      gl.scissor(canvas.width - px, 0, px, canvas.height);
      draw();
      gl.disable(gl.SCISSOR_TEST);
    }
    gpu.showWhenReady(host);
  }
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    const res = Math.min(devicePixelRatio, 1.35, Math.sqrt(1280000 / (width * height)), 1760 / width);
    const w = Math.round(width * res),
      h = Math.round(height * res);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    edge = probe.getBoundingClientRect().width / width;
    if (splash && Math.abs(lastAspect - width / height) > 0.018) {
      splash.remove();
      splash = null;
    }
    stamp = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  let canDraw = fine && !reduce;
  function pointer(e) {
    if (!canDraw || e.pointerType !== 'mouse' || !width || !height || e.buttons) return;
    if (!splash) {
      lastAspect = width / height;
      try {
        splash = createSplash(gpu, lastAspect);
      } catch {
        canDraw = false;
      }
      if (!splash) {
        canDraw = false;
        return;
      }
    }
    splash.point(e.clientX / width, 1 - e.clientY / height, performance.now());
  }
  function leave() {
    splash?.leave();
  }
  function visible() {
    cancelAnimationFrame(raf);
    raf = 0;
    stamp = 0;
    leave();
    if (!document.hidden) resize();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(host);
  obs.observe(probe);
  window.addEventListener('pointermove', pointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', visible);
  resize();
  return () => {
    cancelAnimationFrame(raf);
    obs.disconnect();
    window.removeEventListener('pointermove', pointer);
    document.documentElement.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', visible);
    gpu.dispose();
  };
}
