// Pointer pigment and velocity. Adapted from React Bits Splash Cursor.
// David Haz · fx/LICENSE.md. Original flow and decay. The palette lives in trail.js.
// No click burst, vorticity pass, auto splash, introductory motion or hue cycling.
const kernels = {
  splat: `uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 pointA;
uniform vec2 pointB;
uniform float radius;
void main() {
  vec2 scale = vec2(aspectRatio, 1.0);
  vec2 pa = (vUv - pointA) * scale;
  vec2 ba = (pointB - pointA) * scale;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
  vec2 d = pa - ba * h;
  vec3 base = texture(uTarget, vUv).xyz;
  outColor = vec4(base + exp(-dot(d, d) / radius) * color, 1.0);
}`,
  advection: `uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
  outColor = texture(uSource, coord) / (1.0 + dissipation * dt);
}`,
  divergence: `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  pressure: `uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: `uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(velocity, 0.0, 1.0);
}`,
};

// The V9 solver runs on a staggered pair of surfaces for each field.
function gpuFlow(gpu,w,h,aspect,radius) {
  const { gl, program, buffer, sample, draw } = gpu;
  const ops = (gpu.splashKernels ??= Object.fromEntries(
    Object.entries(kernels).map(([name, src]) => [name, program(src)])
  ));
  const pair = (factor = 1) => [buffer(w * factor, h * factor, true), buffer(w * factor, h * factor, true)];
  const vel = pair(),
    ink = pair(3),
    pressure = pair(),
    div = buffer(w, h, true);
  const texel = (u) => gl.uniform2f(u.texelSize, 1 / w, 1 / h);
  function inject(target, prev, latest, dx, dy) {
    const u = ops.splat(target[1]);
    sample(u.uTarget, target[0]);
    gl.uniform1f(u.aspectRatio, aspect);
    gl.uniform2fv(u.pointA, prev);
    gl.uniform2fv(u.pointB, latest);
    gl.uniform1f(u.radius, radius);
    gl.uniform3f(u.color, dx, dy, 0);
    draw();
    target.reverse();
  }
  function deposit(a,b,dx,dy,power) {
    inject(vel,a,b,dx,dy);
    inject(ink,a,b,power,0);
  }
  function advance(dt) {
    let u = ops.divergence(div);
    texel(u);
    sample(u.uVelocity, vel[0]);
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, pressure[0].fb);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < 10; i++) {
      u = ops.pressure(pressure[1]);
      texel(u);
      sample(u.uDivergence, div);
      sample(u.uPressure, pressure[0], 1);
      draw();
      pressure.reverse();
    }
    u = ops.gradient(vel[1]);
    texel(u);
    sample(u.uPressure, pressure[0]);
    sample(u.uVelocity, vel[0], 1);
    draw();
    vel.reverse();
    for (const target of [vel, ink]) {
      u = ops.advection(target[1]);
      texel(u);
      sample(u.uVelocity, vel[0]);
      sample(u.uSource, target[0], 1);
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, target === vel ? 2 : 3.5 / 2.5);
      draw();
      target.reverse();
    }
    return ink[0];
  }
  function clear() {
    for (const target of [vel[0], ink[0], pressure[0]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }
  return {deposit,advance,clear,remove:()=>[...vel,...ink,...pressure,div].forEach(t=>t.remove())};
}

// Same fluid on devices without floating-point render targets. The velocity
// field is small, and a single channel carries the pigment at triple resolution.
function cpuFlow(w,h,aspect,radius) {
  const n=w*h;
  const alloc=(count=n)=>new Float32Array(count);
  let u=alloc(),v=alloc(),nextU=alloc(),nextV=alloc(),p=alloc(),q=alloc();
  const div=alloc();
  let dye=alloc(n*9),nextDye=alloc(n*9);
  const clamp=(a,b)=>Math.max(0,Math.min(a,b));
  function deposit(from,to,dx,dy,power) {
    const vx=(to[0]-from[0])*aspect, vy=to[1]-from[1];
    const inverse=1/Math.max(1e-9,vx*vx+vy*vy);
    const reach=4*Math.sqrt(radius);
    function inject(f) {
      const W=w*f,H=h*f;
      const startX=Math.max(0,Math.floor((Math.min(from[0],to[0])-reach/aspect)*W));
      const endX=Math.min(W,Math.ceil((Math.max(from[0],to[0])+reach/aspect)*W));
      const startY=Math.max(0,Math.floor((Math.min(from[1],to[1])-reach)*H));
      const endY=Math.min(H,Math.ceil((Math.max(from[1],to[1])+reach)*H));
      for (let j=startY;j<endY;j++) for(let i=startX;i<endX;i++) {
        const ax=((i+.5)/W-from[0])*aspect, ay=(j+.5)/H-from[1];
        const k=clamp((ax*vx+ay*vy)*inverse,1);
        const x=ax-k*vx, y=ay-k*vy;
        const strength=Math.exp(-(x*x+y*y)/radius);
        const idx=j*W+i;
        if(f===1) {u[idx]+=dx*strength; v[idx]+=dy*strength;}
        else dye[idx]+=power*strength;
      }
    }
    inject(1);
    inject(3);
  }
  function read(a,width,height,x,y) {
    x=clamp(x,width-1);
    y=clamp(y,height-1);
    const i=x|0,j=y|0,s=x-i,t=y-j;
    const l=i+j*width,r=i===width-1?l:l+1;
    const z=j===height-1?0:width;
    return (1-t)*(a[l]*(1-s)+a[r]*s)+t*(a[l+z]*(1-s)+a[r+z]*s);
  }
  function advance(dt) {
    for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
      const l=x ? u[k-1] : -u[k], r=x<w-1 ? u[k+1] : -u[k];
      const b=y ? v[k-w] : -v[k], t=y<h-1 ? v[k+w] : -v[k];
      div[k]=(r-l+t-b)*.5;
    }
    p.fill(0);
    for(let it=0;it<10;it++) {
      for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
        const l=x?p[k-1]:p[k], r=x<w-1?p[k+1]:p[k];
        const b=y?p[k-w]:p[k], t=y<h-1?p[k+w]:p[k];
        q[k]=(l+r+b+t-div[k])*.25;
      }
      [p,q]=[q,p];
    }
    for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
      u[k]-=(x<w-1?p[k+1]:p[k])-(x?p[k-1]:p[k]);
      v[k]-=(y<h-1?p[k+w]:p[k])-(y?p[k-w]:p[k]);
    }
    const damp=1/(1+2*dt);
    for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++) {
      const a=x-dt*u[k],b=y-dt*v[k];
      nextU[k]=damp*read(u,w,h,a,b);
      nextV[k]=damp*read(v,w,h,a,b);
    }
    [u,nextU]=[nextU,u];
    [v,nextV]=[nextV,v];
    const cool=1/(1+dt*(3.5/2.5));
    const W=w*3,H=h*3;
    for(let y=0,k=0;y<H;y++) for(let x=0;x<W;x++,k++) {
      const a=(x-1)/3,b=(y-1)/3;
      const dx=read(u,w,h,a,b)*3*dt,dy=read(v,w,h,a,b)*3*dt;
      nextDye[k]=cool*read(dye,W,H,x-dx,y-dy);
    }
    [dye,nextDye]=[nextDye,dye];
    return dye;
  }
  return {deposit,advance,clear(){u.fill(0);v.fill(0);dye.fill(0)},remove(){}};
}

// Radius controls the squared distance in the Gaussian. Keep the original
// velocity, dye injection, 10 pressure iterations and cooling constants.
export function createSplash(gpu,aspect) {
  const size = Math.max(54, Math.min(96, Math.round(250 / Math.max(1, aspect))));
  const w = Math.round(size * Math.max(aspect, 1)),
    h = Math.round(size / Math.min(aspect, 1));
  const radius = 0.0008 * .88 * .88 * Math.max(aspect, 1);
  const flow = gpu ? gpuFlow(gpu,w,h,aspect,radius) : cpuFlow(w,h,aspect,radius);
  let prev = null,
    latest = null,
    expires = 0,
    dirty = false;
  function point(x, y, now) {
    if (!prev || now - expires > 0) prev = [x, y];
    latest = [x, y];
    expires = now + 3200;
  }
  function step(now, dt) {
    if (now > expires) {
      if (dirty) flow.clear();
      dirty = false;
      prev = latest = null;
      return null;
    }
    if (latest && prev) {
      const dx = (latest[0] - prev[0]) * Math.min(1, aspect);
      const dy = (latest[1] - prev[1]) / Math.max(1, aspect);
      const length = Math.hypot(dx, dy) * Math.max(1, aspect);
      if (length > 0.0002 && length < 0.52) {
        const scale = 1 / Math.sqrt(1 + length / (1.77 * Math.sqrt(radius)));
        flow.deposit(prev, latest, dx * 4800 * scale, dy * 4800 * scale, 0.19 * scale);
        dirty = true;
      }
      prev = latest;
      latest = null;
    }
    return dirty ? flow.advance(dt) : null;
  }
  function leave() { prev = latest = null; }
  function reset() {
    leave();
    if (dirty) flow.clear();
    expires = 0;
    dirty = false;
  }
  return {point, step, leave, reset, width:w*3, height:h*3, remove:flow.remove};
}
