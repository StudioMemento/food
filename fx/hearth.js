import { graphics } from './gl.js';
import { field } from './field.js';

const compose = `
uniform sampler2D past;
uniform sampler2D future;
uniform vec2 size;
uniform float edge;
uniform float progress;
uniform float time;
uniform float mobile;
const vec3 amber=vec3(.97647,.45098,.08627);
const vec3 ember=vec3(1.,.30196,.10196);

float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float mist(vec2 p) {
  float sum=0.;
  float a=.53;
  for(int j=0;j<5;j++){
    sum+=a*noise(p);
    p=mat2(1.63,-1.23,1.23,1.63)*p+5.33;
    a*=.49;
  }
  return sum;
}
float bell(float x){return exp(-x*x);}
vec3 atlas(vec2 uv) {return mix(texture(past,uv).rgb,texture(future,uv).rgb,progress);}
vec3 hearth(float x,float y,float side){
  float t=time;
  float fuelY=mix(.345,.44,side)+.04*sin(.59*t+side*2.35);
  float z=y-fuelY;
  float aspect=clamp(edge*size.x/size.y,.192,.68);
  vec2 p=vec2(x*aspect,y);
  vec2 wind=vec2(7.7*side,.0);
  vec2 uv=vec2(mix(x*.48,1.-x*.48,side),y);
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
  float source=.23+.8*smoke+.32*pillar+.42*bloom;
  float flames=lift*(ribbon*(.14+.7*tendril)+rim*.20)*(1.-smoothstep(.31,.72,x));
  float heat=(.58*core+.32*body+.48*flames)*source;
  float haze=lift*bell((x-curl*.64)/.61)*smoke*(.23+.55*tendril);
  vec3 lit=ember*heat*.8+amber*heat*heat*.80+vec3(1.,.88,.55)*pow(heat,4.)*.42;
  vec3 ash=mix(vec3(.30,.16,.108),vec3(.35,.25,.19),smoothstep(.07,.45,z));
  vec3 color=lit+ash*haze;
  return clamp(color,0.,1.)*envelope;
}
void main() {
  float dist=min(vUv.x,1.-vUv.x);
  float x=dist/edge;
  vec3 light=vec3(0.);
  if (x<1.) {
    // Stretch the luminous part of the bank to reach the mobile margin.
    // The overlap is a feathered tail, never the white-hot core.
    float fieldX=mix(x,x*(.255+.145*x),mobile);
    light=hearth(fieldX,vUv.y,step(.5,vUv.x));
    if (mobile>.5) {
      float attenuation=1.-.78*smoothstep(.33,.825,x);
      light*=attenuation*(1.-smoothstep(.76,1.,x));
    }
  }
  // Subpixel quantization only in illuminated areas. Black remains exact black.
  float peak=max(light.r,max(light.g,light.b));
  float dither=(hash(gl_FragCoord.xy)-.5)/255.;
  light=clamp(light+dither*smoothstep(.001,.02,peak),0.,1.);
  outColor=vec4(light,max(light.r,max(light.g,light.b)));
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
  let mobile=0,
    raf = 0,
    stamp = 0,
    clock = 1.55,
    next = -1,
    edge,
    width,
    height,
    ready = false;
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
    const u = paint();
    sample(u.past, fields[0]);
    sample(u.future, fields[1], 1);
    gl.uniform1f(u.mobile,mobile);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.progress, Math.max(0, 1 - (next - clock) / interval));
    gl.uniform1f(u.edge, edge);
    gl.uniform2f(u.size, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    const px = Math.ceil(canvas.width * edge);
    gl.scissor(0, 0, px, canvas.height);
    draw();
    gl.scissor(canvas.width - px, 0, px, canvas.height);
    draw();
    gl.disable(gl.SCISSOR_TEST);
    if (!ready) {
      host.classList.remove('still');
      host.classList.add('lit');
      ready = true;
    }
  }
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    mobile = Number(getComputedStyle(host).getPropertyValue('--mobile-fire')) || 0;
    const res = Math.min(devicePixelRatio, mobile ? 1.8 : 1.35, Math.sqrt(1280000 / (width * height)), 1760 / width);
    const w = Math.round(width * res),
      h = Math.round(height * res);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    edge = probe.getBoundingClientRect().width / width;
    stamp = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function visible() {
    cancelAnimationFrame(raf);
    raf = 0;
    stamp = 0;
    if (!document.hidden) resize();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(host);
  obs.observe(probe);
  document.addEventListener('visibilitychange', visible);
  resize();
  return () => {
    cancelAnimationFrame(raf);
    obs.disconnect();
    document.removeEventListener('visibilitychange', visible);
    gpu.dispose();
  };
}
