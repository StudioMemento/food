import { graphics } from './gl.js';
import { createSplash } from './splash.js';

// Only the simulated pigment is read. The page and its photographs are never
// sampled. Four linear lookups soften the simulation grid before colour mapping.
const shade = `
uniform sampler2D pigment;
uniform vec2 pixel;
uniform float edge;
vec3 palette(float heat) {
  vec3 c=mix(vec3(.84,.069,.009),vec3(1.,.285,.022),smoothstep(.04,.455,heat));
  c=mix(c,vec3(1.,.565,.095),smoothstep(.41,.72,heat));
  return mix(c,vec3(1.,.843,.445),smoothstep(.69,.965,heat));
}
void main() {
  vec2 s=pixel*.56;
  float density=.25*(texture(pigment,vUv+s).r+texture(pigment,vUv-s).r+
                     texture(pigment,vUv+vec2(s.x,-s.y)).r+texture(pigment,vUv+vec2(-s.x,s.y)).r);
  float heat=1.-exp(-density*3.1);
  float contour=length(vec2(dFdx(heat),dFdy(heat)));
  float x=min(vUv.x,1.-vUv.x)/edge;
  float gain=.61+.39*(1.-smoothstep(0.,1.,x));
  float alpha=clamp((.47*heat+1.35*contour)*gain/.84,0.,1.);
  outColor=vec4(palette(heat)*alpha,alpha);
}`;

function hardware(canvas,gpu) {
  const {gl,program,sample,draw}=gpu;
  const paint=program(shade);
  gl.disable(gl.DITHER);
  return {
    resize(w,h) {
      const ratio=Math.min(devicePixelRatio,1.35,Math.sqrt(1280000/(w*h)),1760/w);
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
    },
    render(ink,edge) {
      const u=paint();
      sample(u.pigment,ink);
      gl.uniform2f(u.pixel,1/ink.w,1/ink.h);
      gl.uniform1f(u.edge,edge);
      draw();
    }
  };
}

function software(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  if (!ctx) return null;
  let image,field,levels,w,h,sx,sy;
  const smooth=(a,b,x)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  const mix=(a,b,k)=>a+(b-a)*k;
  const rgb=new Uint8ClampedArray(1024*3);
  for (let i=0;i<1024;i++) {
    const heat=i/1023;
    const a=smooth(.04,.455,heat),b=smooth(.41,.72,heat),c=smooth(.69,.965,heat);
    rgb[i*3]=255*mix(.84,1,a);
    rgb[i*3+1]=255*mix(mix(mix(.069,.285,a),.565,b),.843,c);
    rgb[i*3+2]=255*mix(mix(mix(.009,.022,a),.095,b),.445,c);
  }
  return {
    resize(width,height,flow) {
      w=canvas.width=flow.width;
      h=canvas.height=flow.height;
      sx=w/width;
      sy=h/height;
      image=ctx.createImageData(w,h);
      field=new Float32Array(w*h);
      levels=new Float32Array(w*h);
    },
    render(dye,edge) {
      const out=image.data;
      // Separable equivalent of four samples at +/-0.56 texels.
      for (let i=0;i<dye.length;i++) {
        const x=i%w;
        field[i]=.44*dye[i]+.28*((x?dye[i-1]:dye[i])+(x<w-1?dye[i+1]:dye[i]));
      }
      for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
        const v=.44*field[k]+.28*((y?field[k-w]:field[k])+(y<h-1?field[k+w]:field[k]));
        levels[k]=v<.0002 ? 0 : 1-Math.exp(-3.1*v);
      }
      for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
        const j=4*((h-1-y)*w+x),heat=levels[k];
        if (!heat) {out[j+3]=0;continue;}
        const dx=.5*sx*((x<w-1?levels[k+1]:heat)-(x?levels[k-1]:heat));
        const dy=.5*sy*((y<h-1?levels[k+w]:heat)-(y?levels[k-w]:heat));
        const a=.47*heat+1.35*Math.sqrt(dx*dx+dy*dy);
        const gain=1-.39*smooth(0,edge,Math.min(x+.5,w-x-.5)/w);
        const p=Math.round(heat*1023)*3;
        out[j]=rgb[p];out[j+1]=rgb[p+1];out[j+2]=rgb[p+2];
        out[j+3]=255*a*gain/.84;
      }
      ctx.putImageData(image,0,0);
    }
  };
}

export function mountTrail(motion,fine) {
  const host=document.getElementById('heat-trail');
  const probe=document.querySelector('#hearth i');
  let renderer,gpu,flow,canvas,raf=0,stamp=0,width=0,height=0,edge=.075;
  let softwareOnly=false;
  const enabled=()=>!motion.matches && fine.matches && !document.hidden;
  function stop() {
    cancelAnimationFrame(raf);
    raf=stamp=0;
    host.hidden=true;
    flow?.reset();
  }
  function release() {
    stop();
    flow?.remove();
    gpu?.dispose();
    flow=gpu=renderer=null;
    width=height=0;
    host.replaceChildren();
  }
  function mount() {
    if (!softwareOnly) {
      canvas=document.createElement('canvas');
      try {
        gpu=graphics(canvas);
        const gl=gpu?.gl;
        if (gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) {
          renderer=hardware(canvas,gpu);
        }
      } catch {
        renderer=null;
      }
    }
    if (!renderer) {
      gpu?.dispose();
      gpu=null;
      canvas=document.createElement('canvas');
      renderer=software(canvas);
    } else {
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        if (event.target!==canvas) return;
        softwareOnly=true;
        release();
      },{once:true});
    }
    host.replaceChildren(canvas);
  }
  function size() {
    if (!renderer) mount();
    if (!renderer || !innerWidth || !innerHeight) return false;
    width=innerWidth; height=innerHeight;
    edge=Math.max(.001,probe.getBoundingClientRect().width/width);
    try {
      flow=createSplash(gpu,width/height);
      renderer.resize(width,height,flow);
      return true;
    } catch {
      const retry=!!gpu;
      release();
      softwareOnly=true;
      return retry && size();
    }
  }
  function frame(now) {
    raf=0;
    if (!enabled() || !flow) return stop();
    const dt=stamp ? (now-stamp)*.001 : 1/30;
    if (dt>=.022) {
      stamp=now;
      const ink=flow.step(now,Math.min(.066,dt));
      if (!ink) {
        host.hidden=true;
        return;
      }
      host.hidden=false;
      renderer.render(ink,edge);
    }
    raf=requestAnimationFrame(frame);
  }
  function pointer(e) {
    if (!enabled() || e.pointerType!=='mouse' || e.buttons) return;
    if (!flow && !size()) return;
    flow.point(e.clientX/width,1-e.clientY/height,performance.now());
    if (!raf) raf=requestAnimationFrame(frame);
  }
  function resize() {
    stop();
    flow?.remove();
    flow=null;
  }
  window.addEventListener('pointermove',pointer,{passive:true});
  window.addEventListener('pointerdown',stop,{passive:true});
  window.addEventListener('blur',stop);
  window.addEventListener('resize',resize);
  document.documentElement.addEventListener('pointerleave',()=>flow?.leave());
  document.addEventListener('visibilitychange',stop);
  motion.addEventListener('change',release);
  fine.addEventListener('change',release);
  const dialogs=new MutationObserver(stop);
  document.querySelectorAll('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
}
