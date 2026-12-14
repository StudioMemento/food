import { graphics } from './gl.js';
import { field } from './field.js';

const compose = `
uniform sampler2D past;
uniform sampler2D future;
// Horizontal coordinates are in units of one original ultrawide bank.
uniform vec2 view;  // viewport width in bank units, then the cropped portion
uniform vec3 fade;  // feather range in viewport units and lateral drift
uniform float progress;
uniform float time;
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
vec3 hearth(float x,float y,float side,float dist){
  float t=time;
  float fuelY=mix(.345,.44,side)+.04*sin(.59*t+side*2.35);
  float z=y-fuelY;
  // Same turbulence and proportions as the original ultrawide composition.
  vec2 p=vec2(x*.68,y);
  vec2 wind=vec2(7.7*side,.0);
  vec2 uv=vec2(mix(x*.48,1.-x*.48,side),y);
  vec3 streams=atlas(uv);
  // Warp several layers in the rising hot air. Each bank has an independent phase.
  vec2 q=vec2(p.x*6.,p.y*4.65-t*.135)+wind;
  float v=mist(q+vec2(1.6,2.4));
  float d=mist(q*1.63+vec2(2.4*v,-.104*t));
  float turn=(v-.5)*.8+(d-.5)*.51+.052*(streams.b-.3);
  float dust=mist(vec2(12.,8.)*p+vec2(turn*5.,-t*.43)+wind+2.7*d);
  // Let the same eddies carry the soft edge. A fixed vertical mask would
  // reveal the position of the text gutter as the smoke moves past it.
  float drift=clamp(.81+.64*turn+.24*(v-.5)+.18*(dust-.5),.64,1.);
  float reach=fade.y*mix(1.,drift,fade.z);
  float veil=1.-smoothstep(fade.x,reach,dist);
  if (veil <= 0.) return vec3(0.);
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
  // Bright tips can reach the cooler smoke as it curls. Roll off only those
  // highlights when the core has moved outside the visible frame.
  float excess=max(0.,heat-.245);
  heat-=smoothstep(.17,.406,view.y)*excess*excess/(.215+excess);
  float haze=lift*bell((x-curl*.64)/.61)*smoke*(.23+.55*tendril);
  vec3 lit=ember*heat*.8+amber*heat*heat*.80+vec3(1.,.88,.55)*pow(heat,4.)*.42;
  vec3 ash=mix(vec3(.30,.16,.108),vec3(.35,.25,.19),smoothstep(.07,.45,z));
  vec3 color=lit+ash*haze;
  return clamp(color,0.,1.)*envelope*veil;
}
void main() {
  float dist=min(vUv.x,1.-vUv.x);
  float x=view.y+dist*view.x;
  vec3 light=vec3(0.);
  if(x<1.) light=hearth(x,vUv.y,step(.5,vUv.x),dist);
  float peak=max(light.r,max(light.g,light.b));
  float dither=(hash(gl_FragCoord.xy)-.5)/255.;
  light=clamp(light+dither*smoothstep(.001,.02,peak),0.,1.);
  outColor=vec4(light,max(light.r,max(light.g,light.b)));
}`;

function smooth(a,b,n) {
  const x = Math.max(0, Math.min(1, (n-a)/(b-a)));
  return x*x*(3-2*x);
}

// The 3840 × 1608 reference has 1200 px on each side of the 1440 px menu.
// Both axes follow the same scale. Only the crop and a soft mask track the
// space around the menu. The column breakpoints never change this mapping.
function framing(w,h) {
  const span = h * 1200 / 1608;
  const margin = Math.max(
    Math.min(.10*w,48), Math.min(.06*w,64),
    Math.min(114,.16*(w-760)), (w-1440)/2
  );
  const open = smooth(.04,.64,margin/span) * smooth(680,2070,w);
  const crop = (.406 * (1-open)) * span;
  const start = margin * (.04 + .71*open);
  // Widen the cool tail only. The original source, scale and clock stay put.
  const drift = 1 - smooth(480,1000,w);
  const end = margin * (1.67 - .49*open + 1.36*drift);
  const reach = Math.min(end,span-crop,w*.48);
  return { w, h, span, crop, start, end, reach, drift };
}

function poster(host, fit) {
  const {crop,reach,start,drift} = fit;
  const end = fit.end*(1-.19*drift);
  // Approximate smoothstep at quarter points for the static CSS fallback.
  const stops = ['#000','#000d','#0008','#0002','transparent']
    .map((c,i) => c+' '+(start+(end-start)*i/4)+'px').join(',');
  host.style.setProperty('--reach',reach+'px');
  host.style.setProperty('--crop',crop+'px');
  host.style.setProperty('--feather','linear-gradient(to right,'+stops+')');
  host.style.setProperty('--feather-right','linear-gradient(to left,'+stops+')');
  host.classList.add('still');
}

function renderer(canvas,gpu) {
  const {gl,program,buffer,draw,sample} = gpu;
  const bake = program(field);
  const paint = program(compose);
  const fields = [buffer(88,112), buffer(88,112)];
  const interval = .18;
  let next = -1;
  function refresh(target,t) {
    const u = bake(target);
    gl.uniform1f(u.clockTime,t);
    draw();
  }
  return (time,fit) => {
    if (gl.isContextLost()) return;
    if (next < 0) {
      refresh(fields[0],time);
      next = time + interval;
      refresh(fields[1],next);
    } else if (time >= next) {
      fields.reverse();
      next += interval;
      refresh(fields[1],next);
    }
    const {w,span,crop,start,end,reach,drift} = fit;
    const u = paint();
    sample(u.past,fields[0]);
    sample(u.future,fields[1],1);
    gl.uniform1f(u.time,time);
    gl.uniform1f(u.progress,Math.max(0,1-(next-time)/interval));
    gl.uniform2f(u.view,w/span,crop/span);
    gl.uniform3f(u.fade,start/w,end/w,drift);
    // Keep the center transparent. Only the visible margins run the shader.
    const n = Math.ceil(canvas.width*reach/w);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0,0,n,canvas.height);
    draw();
    gl.scissor(canvas.width-n,0,n,canvas.height);
    draw();
    gl.disable(gl.SCISSOR_TEST);
  };
}

export function mountHearth(host,motion) {
  const canvas = host.querySelector('canvas');
  // Allocate just once. Resizing a WebGL drawing buffer clears its contents.
  // Reserve enough samples for a maximized window and a rotated phone.
  const dpr = Math.min(1.55,devicePixelRatio || 1);
  const width = Math.max(host.clientWidth,screen.width) * dpr;
  const height = Math.max(host.clientHeight,screen.height) * dpr;
  // Bound the extra samples in the longer feather on high-DPI phones.
  // This is a one-time resolution budget and never switches on resize.
  const small = 1 - smooth(480,850,Math.min(screen.width,screen.height));
  canvas.width = Math.round(Math.min(1760,Math.max(800-170*small,width)));
  canvas.height = Math.round(Math.min(1080-140*small,1440000/canvas.width,Math.max(816,height)));

  let render, fit, raf = 0, last = 0, time = 1.55;
  // Under the blurred overlay the same clock can use half as many draws.
  let minFrameMs = 31;
  function paint(now,force=false) {
    if (!render || !fit || document.hidden) return;
    const delta = last ? Math.max(0,now-last) : 0;
    if (!force && last && delta < minFrameMs) return;
    if (!motion.matches) time += Math.min(.08,delta/1000);
    last = now;
    render(time,fit);
  }
  function frame(now) {
    raf = 0;
    if (document.hidden || motion.matches || !render) return;
    paint(now);
    raf = requestAnimationFrame(frame);
  }
  function measure() {
    const w=host.clientWidth, h=host.clientHeight;
    if (!w || !h || (fit?.w===w && fit.h===h)) return;
    fit = framing(w,h);
    // Paint the new crop before compositing. No empty frame or time reset.
    if (render) paint(performance.now(),true);
    else poster(host,fit);
  }
  function sync() {
    cancelAnimationFrame(raf);
    raf = last = 0;
    if (!render || document.hidden) return;
    paint(performance.now(),true);
    if (!motion.matches) raf = requestAnimationFrame(frame);
  }
  function start() {
    let gpu;
    try {
      gpu = graphics(canvas);
      if (gpu) render = renderer(canvas,gpu);
    } catch (error) {
      gpu?.dispose();
      console.warn('Memento Food / hearth',error);
    }
    if (!render) {
      if (fit) poster(host,fit);
      return;
    }
    sync();
    host.classList.remove('still');
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    render = null;
    sync();
    if (fit) poster(host,fit);
  });
  canvas.addEventListener('webglcontextrestored',start);
  const panels = new MutationObserver(() => {
    minFrameMs = document.querySelector('.sheet[open]') ? 63 : 31;
  });
  document.querySelectorAll('dialog.sheet').forEach(el => panels.observe(el,{attributes:true,attributeFilter:['open']}));
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',measure,{passive:true});
  new ResizeObserver(measure).observe(host);
  start();
  measure();
}
