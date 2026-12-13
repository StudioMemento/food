// Pointer pigment and velocity. Adapted from React Bits Splash Cursor.
// David Haz · fx/LICENSE.md. Monochrome #f97316, pigment tuned for the desktop wake.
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
export function createSplash(gpu, aspect) {
  const { gl, program, buffer, sample, draw } = gpu;
  if (!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
    return null;
  const ops = (gpu.splashKernels ??= Object.fromEntries(
    Object.entries(kernels).map(([name, src]) => [name, program(src)])
  ));
  const size = Math.max(54, Math.min(96, Math.round(250 / Math.max(1, aspect))));
  const w = Math.round(size * Math.max(aspect, 1)),
    h = Math.round(size / Math.min(aspect, 1));
  const pair = (factor = 1) => [buffer(w * factor, h * factor, true), buffer(w * factor, h * factor, true)];
  const vel = pair(),
    ink = pair(3),
    pressure = pair(),
    div = buffer(w, h, true);
  let prev = null,
    latest = null,
    expires = 0,
    dirty = false;
  const texel = (u) => gl.uniform2f(u.texelSize, 1 / w, 1 / h);
  function point(x, y, now) {
    if (!prev || now - expires > 0) prev = [x, y];
    latest = [x, y];
    expires = now + 1750;
  }
  function inject(target, dx, dy, power) {
    const u = ops.splat(target[1]);
    sample(u.uTarget, target[0]);
    gl.uniform1f(u.aspectRatio, aspect);
    gl.uniform2fv(u.pointA, prev);
    gl.uniform2fv(u.pointB, latest);
    gl.uniform1f(u.radius, 0.00034 * Math.min(1.8, Math.max(aspect, 1)));
    gl.uniform3f(u.color, dx, dy, power);
    draw();
    target.reverse();
  }
  function step(now, dt) {
    if (now > expires) {
      if (dirty) {
        for (const target of [vel[0], ink[0], pressure[0]]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        dirty = false;
      }
      prev = null;
      latest = null;
      return null;
    }
    if (latest && prev) {
      const dx = (latest[0] - prev[0]) * Math.min(1, aspect);
      const dy = (latest[1] - prev[1]) / Math.max(1, aspect);
      const length = Math.hypot(dx, dy) * Math.max(1, aspect);
      if (length > 0.0002 && length < 0.52) {
        const scale =
          1 / Math.sqrt(1 + length / (1.77 * Math.sqrt(0.00034 * Math.min(1.8, Math.max(aspect, 1)))));
        inject(vel, dx * 2270 * scale, dy * 2270 * scale, 0);
        inject(ink, 0.166 * scale, 0, 0);
        dirty = true;
      }
      prev = latest;
      latest = null;
    }
    if (!dirty) return null;
    let u = ops.divergence(div);
    texel(u);
    sample(u.uVelocity, vel[0]);
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, pressure[0].fb);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < 6; i++) {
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
      gl.uniform1f(u.dissipation, target === vel ? 2 : 2.85);
      draw();
      target.reverse();
    }
    return ink[0];
  }
  return {
    point,
    step,
    remove: () => [...vel, ...ink, ...pressure, div].forEach((t) => t.remove()),
    leave: () => {
      prev = null;
      latest = null;
    },
  };
}
