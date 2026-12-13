// A single cooling stroke. Geometry is in CSS pixels and time in milliseconds.
// Each span is continuous. At a join, retrace or crossing only the highest
// temperature survives. Neither the colour nor the path uses a sampled texture.
const lifetime = 880;
const radiusFor = height => Math.min(48, Math.max(24, height * .0345));

const strokeVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 ends;
layout(location=1) in vec2 levels;
uniform vec2 viewport;
uniform float radius;
out vec2 p;
flat out vec2 ab;
flat out vec2 heat;
void main(){
  vec2 a=ends.xy, b=ends.zw;
  vec2 corner=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
  vec2 coord=mix(min(a,b)-radius,max(a,b)+radius,corner);
  p=(coord-a)/radius;
  ab=(b-a)/radius;
  heat=levels;
  gl_Position=vec4(coord/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const strokeFragment = `#version 300 es
precision highp float;
in vec2 p;
flat in vec2 ab;
flat in vec2 heat;
out vec4 colour;
void main(){
  // Maximise interpolated heat minus squared distance along the entire span.
  float dh=heat.y-heat.x;
  float u=clamp((dot(p,ab)+.5*dh)/max(dot(ab,ab),1e-8),0.,1.);
  vec2 d=p-u*ab;
  float t=clamp(heat.x+u*dh-dot(d,d),0.,1.);
  float t2=t*t, t4=t2*t2;
  float alpha=.80*t2;
  // Premultiplied copper, orange, gold, then a short ivory core.
  colour=alpha*vec4(.94*t*(1.67-.67*t), .773*t4, .51*t4*t4*t2, 1.);
}`;

function gpuRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{
    alpha:true, premultipliedAlpha:true, antialias:false,
    stencil:false, depth:false, powerPreference:'low-power'
  });
  if (!gl || gl.isContextLost()) return null;
  const program=gl.createProgram();
  for (const [type,src] of [[gl.VERTEX_SHADER,strokeVertex],[gl.FRAGMENT_SHADER,strokeFragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const viewport=gl.getUniformLocation(program,'viewport');
  const radius=gl.getUniformLocation(program,'radius');
  const vbo=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);
  gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
  for (const i of [0,1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i,1);
  }
  gl.disable(gl.DITHER);
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.MAX);
  gl.blendFunc(gl.ONE,gl.ONE);
  return {
    clear() { gl.clear(gl.COLOR_BUFFER_BIT); },
    draw(spans,width,height,r) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(viewport,width,height);
      gl.uniform1f(radius,r);
      gl.bufferData(gl.ARRAY_BUFFER,spans,gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,spans.length/6);
    }
  };
}

// CPU version of the same analytic field for devices without WebGL 2.
// Compute only touched tiles. There are no input pixels or blended stamps.
function softwareRenderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  if (!ctx) return null;
  const tile=96;
  const output=ctx.createImageData(tile,tile);
  const field=new Float32Array(tile*tile);
  const dirty=[], jobs=new Map();
  function clear() {
    for (const [x,y] of dirty) ctx.clearRect(x,y,tile,tile);
    dirty.length=0;
  }
  function draw(spans,width,height,r) {
    clear();
    const scale=canvas.width/width, radius=r*scale;
    const stride=Math.ceil(canvas.width/tile);
    for (let i=0;i<spans.length;i+=6) {
      const x0=spans[i]*scale, y0=spans[i+1]*scale;
      const x1=spans[i+2]*scale, y1=spans[i+3]*scale;
      const ax=Math.max(0,Math.floor(Math.min(x0,x1)-radius));
      const ay=Math.max(0,Math.floor(Math.min(y0,y1)-radius));
      const bx=Math.min(canvas.width,Math.ceil(Math.max(x0,x1)+radius));
      const by=Math.min(canvas.height,Math.ceil(Math.max(y0,y1)+radius));
      const dx=x1-x0, dy=y1-y0, length2=Math.max(.000001,dx*dx+dy*dy);
      const base=spans[i+4], gradient=spans[i+5]-base;
      const piece={ax,ay,bx,by,x0,y0,dx,dy,length2,base,gradient};
      for (let row=Math.floor(ay/tile);row*tile<by;row++) {
        for (let col=Math.floor(ax/tile);col*tile<bx;col++) {
          const key=row*stride+col;
          if (!jobs.has(key)) jobs.set(key,[]);
          jobs.get(key).push(piece);
        }
      }
    }
    const rr=radius*radius;
    const data=output.data;
    for (const [key,parts] of jobs) {
      const left=(key%stride)*tile, top=Math.floor(key/stride)*tile;
      field.fill(0);
      for (const part of parts) {
        const {x0,y0,dx,dy,length2,base,gradient}=part;
        const lo=Math.max(left,part.ax), hi=Math.min(left+tile,part.bx);
        const bottom=Math.min(top+tile,part.by);
        for (let y=Math.max(top,part.ay);y<bottom;y++) {
          const py=y+.5-y0, offset=py*dy+gradient*.5*rr;
          let n=(y-top)*tile+lo-left;
          for (let x=lo;x<hi;x++,n++) {
            const px=x+.5-x0;
            const u=Math.max(0,Math.min(1,(px*dx+offset)/length2));
            const a=px-dx*u, b=py-dy*u;
            const t=base+u*gradient-(a*a+b*b)/rr;
            if (t>field[n]) field[n]=t;
          }
        }
      }
      for (let i=0,j=0;i<field.length;i++,j+=4) {
        const t=field[i], t2=t*t, t4=t2*t2;
        data[j]=255*.94*t*(1.67-.67*t);
        data[j+1]=255*.773*t4;
        data[j+2]=255*.51*t4*t4*t2;
        data[j+3]=255*.80*t2;
      }
      ctx.putImageData(output,left,top);
      dirty.push([left,top]);
    }
    jobs.clear();
  }
  return {draw,clear};
}

// Time is interpolated together with position. Subdivide only curved spans.
// Straight motion at any input frequency gives the same centreline.
function strokePath(samples,now) {
  const output=[];
  let previous;
  function lineTo(x,y,h) {
    if (previous && (h>0 || previous.h>0) &&
        (x!==previous.x || y!==previous.y)) {
      output.push(previous.x,previous.y,x,y,previous.h,h);
    }
    previous={x,y,h};
  }
  const mid=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,h:(a.h+b.h)*.5});
  const path=samples.map(p=>{
    const age=Math.max(0,(now-p.t)/lifetime);
    return {x:p.x,y:p.y-9*age*age,h:1-age,begin:p.begin};
  });
  for (let i=0;i<path.length;i++) {
    const p=path[i], a=path[i-1], b=path[i+1];
    if (p.begin || !a) {
      previous=p;
      continue;
    }
    if (!b || b.begin) {
      lineTo(p.x,p.y,p.h);
      continue;
    }
    const l=mid(a,p), r=mid(p,b);
    lineTo(l.x,l.y,l.h);
    const bend=Math.hypot(l.x+r.x-2*p.x,l.y+r.y-2*p.y);
    const steps=Math.min(10,Math.max(1,Math.ceil(Math.sqrt(bend))));
    for (let k=1;k<=steps;k++) {
      const t=k/steps, u=1-t;
      lineTo(u*u*l.x+2*u*t*p.x+t*t*r.x,
             u*u*l.y+2*u*t*p.y+t*t*r.y,
             u*u*l.h+2*u*t*p.h+t*t*r.h);
    }
  }
  return new Float32Array(output);
}

export function mountTrail(motion,fine) {
  const host=document.getElementById('heat-trail');
  const samples=[];
  let renderer,canvas,raf=0,width=0,height=0,broken=true;
  const enabled=()=>!motion.matches && fine.matches && !document.hidden;
  function reset() {
    cancelAnimationFrame(raf);
    raf=0;
    broken=true;
    samples.length=0;
    renderer?.clear();
    host.hidden=true;
  }
  function mount(software=false) {
    canvas=document.createElement('canvas');
    renderer=software ? null : gpuRenderer(canvas);
    if (!renderer) {
      canvas=document.createElement('canvas');
      renderer=softwareRenderer(canvas);
    } else {
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        reset();
        mount(true);
      },{once:true});
    }
    host.replaceChildren(canvas);
    width=height=0;
  }
  function render(now) {
    raf=0;
    if (!enabled() || !samples.length || now-samples.at(-1).t>=lifetime) {
      reset();
      return;
    }
    while (samples.length>1 && now-samples[1].t>=lifetime) samples.shift();
    const spans=strokePath(samples,now);
    if (spans.length && renderer) {
      host.hidden=false;
      renderer.draw(spans,width,height,radiusFor(height));
    } else renderer?.clear();
    raf=requestAnimationFrame(render);
  }
  function pointer(e) {
    if (e.pointerType!=='mouse' || !enabled() || e.buttons) return;
    if (!renderer) mount();
    if (!renderer) return;
    if (width!==innerWidth || height!==innerHeight) {
      reset();
      width=innerWidth; height=innerHeight;
      const dpr=Math.min(devicePixelRatio,2,Math.sqrt(6000000/(width*height)));
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
    }
    const now=performance.now();
    const events=e.getCoalescedEvents?.();
    for (const point of events?.length ? events : [e]) {
      const x=point.clientX, y=point.clientY;
      const t=Math.min(now,Math.max(now-90,point.timeStamp));
      const prev=samples.at(-1);
      const dt=prev ? t-prev.t : Infinity;
      const d=prev ? Math.hypot(x-prev.x,y-prev.y) : Infinity;
      // Break a stroke after a pause or a viewport jump. Never mirror or wrap.
      const begin=broken || dt>145 || dt<0 || d>Math.min(Math.max(320,width*.43),160+Math.max(0,dt)*9);
      if (!begin && d<.45) continue;
      if (!begin && !prev.begin && dt<4 && d<6 && t-samples.at(-2).t<8) samples.pop();
      samples.push({x,y,t,begin});
      broken=false;
    }
    if (!raf && samples.length>=2) raf=requestAnimationFrame(render);
  }
  window.addEventListener('pointermove',pointer,{passive:true});
  window.addEventListener('pointerdown',reset,{passive:true});
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  document.documentElement.addEventListener('pointerleave',reset);
  document.addEventListener('visibilitychange',reset);
  motion.addEventListener('change',reset);
  fine.addEventListener('change',reset);
  const dialogs=new MutationObserver(reset);
  document.querySelectorAll('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
}

