import { graphics } from './gl.js';

// A pair of independently rising wisps. Positions are measured in CSS pixels
// with one common length unit. Height changes reveal more of the field.
const haze = `
uniform vec2 size;
uniform float edge;
uniform float time;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.11369,.13787));
  q += dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float octave(vec2 p) {
  mat2 spin=mat2(1.63,-1.23,1.23,1.63);
  float d=.57*noise(p);
  p=spin*p+7.13;
  d+=.28*noise(p);
  p=spin*p+7.13;
  return d+.15*noise(p);
}
void main() {
  float side=step(.5,vUv.x);
  float fromSide=min(vUv.x,1.-vUv.x);
  float x=fromSide/edge;
  float y=vUv.y;
  float unit=clamp(min(size.x,size.y)*.178,62.,112.);
  vec2 p=vec2(fromSide,y)*size/unit;
  float t=time*(1.+.105*side);
  p+=vec2(2.16+side*24.57,6.31+side*37.21-t*.246);

  // The broad draught carries a persistent veil. Small curls and warmer
  // folds drift at different speeds, with no gaps in the underlying haze.
  vec2 a=vec2(octave(.97*p+vec2(.082*t,2.1)),
              octave(1.14*p+vec2(8.7,-.064*t)))-.5;
  vec2 q=1.55*p+vec2(a.y,-a.x)*1.58;
  vec2 b=vec2(octave(q+vec2(12.,t*.11)),
              octave(q+vec2(-.146*t,3.8)))-.5;
  vec2 w=p+vec2(a.y,-a.x)*.71+vec2(b.y,-b.x)*.38;
  float eddy=octave(w*3.18+vec2(.14*t,-.04*t))-.5;
  float curl=octave(6.7*w+vec2(2.5*eddy,1.41*eddy-.13*t))-.5;
  float body=octave(w*1.07+vec2(11.9,-.05*t));
  float draft=octave(p*.57+vec2(2.2,-.073*t));
  float billow=body+.47*eddy+.17*curl;
  float cloud=smoothstep(.21,.81,billow);
  float fold=1.-smoothstep(.0,.09,abs(billow-.576));
  float lit=smoothstep(.24,.79,.53+.84*b.x-.75*a.x+.5*eddy);
  float pocket=smoothstep(.28,.675,draft+.47*a.y+.18*b.y);
  float reach=.83+clamp(.65*a.y+.48*b.x+.30*eddy,-.22,.21);
  float feather=(1.-smoothstep(.035,reach+.11,x))*(1.-smoothstep(.73,1.,x));
  float topBottom=.57+.43*smoothstep(.0,.17,y)*(1.-smoothstep(.82,1.,y));
  float visibility=feather*topBottom*(.67+.33*pocket);
  float veil=.42+.54*cloud+.22*draft;
  vec3 soot=vec3(.135,.076,.05)*veil;
  vec3 ember=vec3(.28,.094,.021)*(.18+.82*lit)*(.52*cloud+.48*fold)*(.86+.6*curl);
  vec3 col=(soot+ember)*visibility*1.1;
  // Lighten compositing compares real channel values even over a photograph.
  float d=(hash(gl_FragCoord.xy)-.5)/255.;
  outColor=vec4(max(vec3(0.),col+d*smoothstep(.0,.013,col.r)),1.);
}`;

// The fallback also evaluates moving, warped noise. Only the two narrow
// margins are rasterised, on a coarser grid with the same physical scale.
function softHaze(host) {
  const page=document.createElement('canvas');
  page.className='soft-haze';
  const ctx=page.getContext('2d',{alpha:true});
  if (!ctx) return null;
  host.appendChild(page);
  const a=new Float32Array(65536);
  let seed=41472;
  for (let i=0;i<a.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    a[i]=seed/4294967296;
  }
  function noise(x,y) {
    const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
    const s=u*u*(3-2*u), t=v*v*(3-2*v);
    const l=ix&255, r=(ix+1)&255, b=(iy&255)<<8, h=((iy+1)&255)<<8;
    return (1-t)*(a[b+l]*(1-s)+a[b+r]*s)+t*(a[h+l]*(1-s)+a[h+r]*s);
  }
  function octave(x,y) {
    const i=1.63*x+1.23*y+7.13, j=-1.23*x+1.63*y+7.13;
    return .57*noise(x,y)+.28*noise(i,j)+.15*noise(1.63*i+1.23*j+7.13,-1.23*i+1.63*j+7.13);
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u);};
  let bank,unit,stepX,stepY,margin;
  return {
    resize(w,h,edge) {
      const ratio=Math.min(.53,530/h,Math.sqrt(17000/(2*w*h*edge)));
      page.width=Math.round(w*ratio);
      page.height=Math.round(h*ratio);
      margin=w*edge;
      bank=ctx.createImageData(Math.ceil(page.width*edge),page.height);
      unit=Math.max(62,Math.min(112,Math.min(w,h)*.178));
      stepX=w/page.width;
      stepY=h/page.height;
    },
    draw(clock) {
      const {width:n,height:m,data}=bank;
      for(let side=0;side<2;side++) {
        const t=clock*(1+side*.105);
        for(let i=0;i<m;i++) {
          const y=1-(i+.5)/m;
          const fade=.57+.43*ease(0,.17,y)*(1-ease(.82,1,y));
          const v=y*m*stepY/unit+6.31+side*37.21-t*.246;
          for(let j=0;j<n;j++) {
            const x=(j+.5)*stepX/margin;
            const u=x*margin/unit+2.16+side*24.57;
            const ax=octave(.97*u+.082*t,.97*v+2.1)-.5;
            const ay=octave(1.14*u+8.7,1.14*v-.064*t)-.5;
            const qx=1.55*u+ay*1.58,qy=1.55*v-ax*1.58;
            const bx=octave(qx+12,qy+.11*t)-.5,by=octave(qx-.146*t,qy+3.8)-.5;
            const wx=u+ay*.71+by*.38,wy=v-ax*.71-bx*.38;
            const eddy=octave(wx*3.18+.14*t,wy*3.18-.04*t)-.5;
            const curl=octave(wx*6.7+2.5*eddy,wy*6.7+1.41*eddy-.13*t)-.5;
            const billow=octave(1.07*wx+11.9,1.07*wy-.05*t)+.47*eddy+.17*curl;
            const draft=octave(.57*u+2.2,.57*v-.073*t);
            const cloud=ease(.21,.81,billow);
            const fold=1-ease(0,.09,Math.abs(billow-.576));
            const lit=ease(.24,.79,.53+.84*bx-.75*ax+.5*eddy);
            const pocket=ease(.28,.675,draft+.47*ay+.18*by);
            const reach=.83+Math.max(-.22,Math.min(.21,.65*ay+.48*bx+.30*eddy));
            const fadeX=(1-ease(.035,reach+.11,x))*(1-ease(.73,1,x));
            const gain=255*1.1*fadeX*fade*(.67+.33*pocket);
            const light=(.18+.82*lit)*(.52*cloud+.48*fold)*(.86+.6*curl);
            const veil=.42+.54*cloud+.22*draft;
            const k=(i*n+(side ? n-j-1 : j))*4;
            data[k]=gain*(.135*veil+.28*light);
            data[k+1]=gain*(.076*veil+.094*light);
            data[k+2]=gain*(.05*veil+.021*light);
            data[k+3]=255;
          }
        }
        ctx.putImageData(bank,side ? page.width-n : 0,0);
      }
    },
    stop(){page.remove();}
  };
}

function liveHaze(canvas,gpu) {
  const {gl,program,draw}=gpu;
  const paint=program(haze);
  let w,h,edge;
  return {
    resize(width,height,extent) {
      w=width; h=height; edge=extent;
      const scale=Math.min(devicePixelRatio,1.15,Math.sqrt(485000/(w*h)));
      const rw=Math.round(w*scale),rh=Math.round(h*scale);
      if (canvas.width!==rw) canvas.width=rw;
      if (canvas.height!==rh) canvas.height=rh;
    },
    draw(time) {
      if (gl.isContextLost()) return;
      const u=paint(), n=Math.ceil(canvas.width*edge);
      gl.uniform2f(u.size,w,h);
      gl.uniform1f(u.edge,edge);
      gl.uniform1f(u.time,time);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0,0,n,canvas.height);
      draw();
      gl.scissor(canvas.width-n,0,n,canvas.height);
      draw();
      gl.disable(gl.SCISSOR_TEST);
    },
    stop(){gpu.dispose();}
  };
}

export function mountHaze(host,reduce,software=false) {
  const canvas=host.querySelector('canvas'),probe=host.querySelector('i');
  let renderer,gpu;
  try {
    gpu=software ? null : graphics(canvas);
    if (gpu) renderer=liveHaze(canvas,gpu);
  } catch {
    gpu?.dispose();
  }
  const soft=!renderer;
  if (soft) renderer=softHaze(host);
  if (!renderer) return;
  canvas.hidden=soft;
  host.classList.remove('still');
  host.classList.add('lit');
  // Resize and draw in the same frame. Safari can resize its visual viewport
  // throughout a gesture. Restarting the animation then would freeze the flow.
  let raf=0,last=0,clock=1.55,dirty=true;
  function frame(now) {
    raf=0;
    if (document.hidden) return;
    if (!reduce) raf=requestAnimationFrame(frame);
    if (dirty) {
      const w=host.clientWidth,h=host.clientHeight;
      if (!w || !h) return;
      const edge=probe.getBoundingClientRect().width/w;
      if (!edge) return;
      renderer.resize(w,h,edge);
      dirty=false;
    } else if (last && now-last < (soft ? 31 : 15)) return;
    if (last) clock+=Math.min(.1,(now-last)*.001);
    last=now;
    renderer.draw(clock);
  }
  function resize() {
    dirty=true;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf=last=0;
    } else if (!raf) raf=requestAnimationFrame(frame);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(probe);
  document.addEventListener('visibilitychange',resize);
  resize();
  return ()=>{
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange',resize);
    observer.disconnect();
    renderer.stop();
    canvas.hidden=false;
  };
}
