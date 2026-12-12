// WebGL2 utilities shared by the edge field, ink simulation and bread material.
const vertex = `#version 300 es
precision highp float;
uniform vec2 texelSize;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main(){
  vUv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*vUv-1.,0.,1.);
  vL=vUv-vec2(texelSize.x,0.); vR=vUv+vec2(texelSize.x,0.);
  vT=vUv+vec2(0.,texelSize.y); vB=vUv-vec2(0.,texelSize.y);
}`;
const header = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`;
export function graphics(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl || gl.isContextLost()) return;
  const programs = [],
    buffers = new Set();
  function compile(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  }
  function program(code) {
    const p = gl.createProgram();
    const vert = compile(gl.VERTEX_SHADER, vertex),
      frag = compile(gl.FRAGMENT_SHADER, header + code);
    gl.attachShader(p, vert);
    gl.attachShader(p, frag);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getShaderInfoLog(frag) || gl.getProgramInfoLog(p));
    }
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    programs.push(p);
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      uniforms[n] = gl.getUniformLocation(p, n);
    }
    return (target = null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.fb || null);
      gl.viewport(0, 0, target?.w || canvas.width, target?.h || canvas.height);
      gl.useProgram(p);
      return uniforms;
    };
  }
  function buffer(w, h, floating = false) {
    const texture = gl.createTexture(),
      fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      floating ? gl.RGBA16F : gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      floating ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(fb);
      throw new Error('Unsupported render target');
    }
    const b = {
      w,
      h,
      fb,
      texture,
      remove() {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(fb);
        buffers.delete(b);
      },
    };
    buffers.add(b);
    return b;
  }
  function sample(location, target, unit = 0) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.uniform1i(location, unit);
  }
  // A submitted draw may still be in the GPU queue on the first Safari
  // paint. Retain the poster until the first complete frame is available.
  let pending = 0,
    sync = null,
    presented = false;
  function showWhenReady(host) {
    if (presented || pending) return;
    sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const commit = () => {
      if (gl.isContextLost()) return;
      if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
        pending = requestAnimationFrame(commit);
        return;
      }
      if (sync) gl.deleteSync(sync);
      sync = null;
      pending = 0;
      presented = true;
      host.classList.remove('still');
      host.classList.add('lit');
    };
    pending = requestAnimationFrame(commit);
  }
  function dispose() {
    cancelAnimationFrame(pending);
    if (sync && !gl.isContextLost()) gl.deleteSync(sync);
    for (const p of programs) gl.deleteProgram(p);
    for (const b of buffers) b.remove();
  }
  return {
    gl,
    program,
    buffer,
    sample,
    showWhenReady,
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    dispose,
  };
}
