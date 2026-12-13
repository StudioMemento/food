import { graphics } from './gl.js';

// Signed distances for an extruded camera mark and a curved lower-case f.
// Proofing expands the outline. Browning, opened scores and highlights
// use the same local temperature so each transition can reverse smoothly.
const bread = `
uniform float facebook;
uniform float baked;
uniform float resolution;

float hash(vec2 p) {
  vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
mat2 octave=mat2(1.748,1.016,-1.016,1.748);
float fbm(vec2 p){
  float v=.56*noise(p);
  p=octave*p+7.13;v+=.26*noise(p);
  p=octave*p+17.6;v+=.12*noise(p);
  p=octave*p-9.2;v+=.06*noise(p);
  return v;
}
float box(vec2 p, vec2 h,float radius){
  vec2 d=abs(p)-(h-radius);
  return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
}
float join(float a,float b,float k) {
  float h=max(k-abs(a-b),0.);
  return min(a,b)-h*h*.25/k;
}
float mark(vec2 p){
  if(facebook<.5) {
    float outline=abs(box(p,vec2(.638),.342))-.083;
    float lens=abs(length(p)-.292)-.084;
    float light=length(p-vec2(.389,.389))-.087;
    return min(min(outline,lens),light);
  }
  p.x+=.035;
  vec2 q=p-vec2(.244,.328);
  float curve;
  if(q.x<=0. && q.y>=0.)curve=abs(length(q)-.262)-.154;
  else curve=min(length(vec2(q.x+.262,max(0.,q.y))),length(vec2(min(0.,q.x),q.y-.262)))-.154;
  curve=-join(-curve,p.y+.766,.077);
  curve=-join(-curve,.447-p.x,.073);
  float arm=box(vec2(p.x+.003+max(.0,.015-p.y)*smoothstep(.15,.38,p.x)*.18,p.y-.093),vec2(.403,.134),.050);
  return join(curve,arm,.086);
}
float sq(float a){return a*a;}
float g(float a){return exp(-a*a);}
// The scores are elliptical cuts over the outside loaf only.
float cut(vec2 p,float turn, vec2 offset,float size) {
  vec2 q=p-offset;
  float c=cos(turn),s=sin(turn);
  vec2 v=mat2(c,s,-s,c)*q;
  return length(vec2(v.x*mix(.030,.019,baked)/size,v.y));
}
void main() {
  vec2 uv=vUv*2.-1.;
  vec2 p=uv*vec2(1.,1.018)/(1.+.034*baked);
  float grain=hash(floor((p+2.)*600.));
  float fold=fbm(p*5.25);
  vec2 offset=vec2(fold-.5,fbm(p*6.75+19.)-.5);
  vec2 coord=p+offset*.029;
  float low=fbm(coord*16.+4.);
  float mid=fbm(coord*42.-3.);
  float fine=noise(coord*174.);
  float bubbles=fbm(coord*102.+49.);
  float cook=smoothstep(.04,.96,baked*1.72-.36-.31*p.y+.24*(fold-.5)+.22*(low-.5));
  float radius=mix(.086,.157,facebook);
  float base=mark(coord);
  float d=base-(.014*low+.015*(fold-.5)+.0012*(fine-.5)+.014*cook);
  float df=1.95/resolution;
  float surface=1.-smoothstep(-df,df,d);
  float shadow=mark(coord+vec2(-.046,.078));
  float w=clamp(-d/(radius+.016),0.,1.);
  float arc=sqrt(max(0.,1.-sq(1.-w)));
  float scar=1.;
  vec2 u=coord+vec2((low-.5)*.021,(mid-.5)*.025);
  if(facebook<.5) {
    scar=min(cut(u,-.76,vec2(-.25,.638),.136),cut(u,-.76,vec2(-.04,.638),.136));
    scar=min(scar,cut(u,-.76,vec2(.17,.638),.136));
    scar=min(scar,cut(u,-.90,vec2(-.636,-.18),.144));
    scar=min(scar,cut(u,-.90,vec2(-.636,.03),.144));
    scar=min(scar,cut(u,-.56,vec2(.255,-.635),.136));
    scar=min(scar,cut(u,-.56,vec2(.04,-.635),.136));
  } else {
    scar=min(cut(u,-.59,vec2(-.02,-.26),.194),cut(u,-.59,vec2(-.02,-.44),.194));
    scar=min(scar,cut(u,-.59,vec2(-.02,-.60),.171));
    scar=min(scar,cut(u,-.84,vec2(.24,.58),.174));
  }
  float incision=1.-smoothstep(.008,.023+.018*cook,scar);
  float pore=smoothstep(.65,.94,bubbles+.09*fine);
  float blister=smoothstep(.67,.89,mid*.78+.22*fine);
  float rough=.006*(low-.5)+.004*(mid-.5)+.0018*(bubbles-.5);
  float height=arc*radius*(.86+.14*cook)+.011*(fold-.5)+rough*(.52+.58*cook)
    -.0018*pore+.003*blister-(.003+.005*cook)*incision+(.0015+.0035*cook)*g((scar-.035)/.012);
  vec3 n=normalize(vec3(-dFdx(height)*resolution*.5,-dFdy(height)*resolution*.5,1.));
  vec3 key=normalize(vec3(-.54,.79,.78)), rim=normalize(vec3(.81,.37,-.32));
  vec3 h=normalize(key+vec3(0.,0.,1.));
  float gloss=pow(max(0.,dot(n,h)),22.)*.20+pow(max(0.,dot(n,h)),72.)*.25;
  float light=clamp(.14+.87*max(.0,dot(n,key))+.18*n.z+.38*max(.0,dot(n,rim)),0.,1.3);
  float heat=clamp(.14+.65*arc+(low-.5)*.42+(fold-.5)*.39+(mid-.5)*.24+.32*blister-.66*incision,0.,1.);
  vec3 dough=mix(vec3(.77,.591,.397),vec3(1.,.929,.78),.24+.42*arc+.41*low);
  vec3 roll=mix(vec3(1.,.798,.446),vec3(.951,.495,.16),smoothstep(.12,.59,heat));
  roll=mix(roll,vec3(.39,.096,.018),smoothstep(.57,1.13,heat));
  float flour=smoothstep(.58,.85,.39*low+.26*mid+.18*fine+.17*grain+.08*(1.-cook));
  float salt=smoothstep(.78,.97,fine*grain);
  vec3 albedo=mix(dough,roll,cook);
  albedo=mix(albedo,vec3(1.,.95,.80),.44*flour+.16*salt);
  albedo*=1.-.28*pore-.15*incision+(.09+.07*cook)*(grain-.5);
  vec3 diffuse=albedo*(light*vec3(1.,.973,.92)+vec3(.093,.048,.019))*(.62+.38*arc);
  vec3 reflectance=vec3(1.,.885,.66)*gloss*(.28+.72*cook)*(.92-.68*flour);
  vec3 glow=vec3(1.,.49,.18)*.33*pow(max(0.,dot(n,rim)),6.);
  vec3 color=diffuse+reflectance+glow;
  // Soft occlusion on the matte tabletop, with a warm reflection at the rim.
  float occlusion=.79*exp(-max(0.,shadow)*14.);
  float warmth=g((base+.005)*10.)*cook*.25;
  float alpha=mix(max(occlusion,warmth),1.,surface);
  outColor=vec4(mix(vec3(.63,.18,.018)*warmth,color,surface),alpha);
}`;

export function breadPainter(canvas, name) {
  const renderer = graphics(canvas);
  if (!renderer) return;
  const { gl, program, draw } = renderer;
  const render = program(bread);
  return (value) => {
    const u = render();
    gl.uniform1f(u.facebook, name === 'facebook' ? 1 : 0);
    gl.uniform1f(u.baked, value);
    gl.uniform1f(u.resolution, canvas.width);
    draw();
  };
}

// The nine material samples in each atlas come from the same shader above.
// Premultiplied weights keep holes and thin crust edges transparent throughout.
function oven(root) {
  const img = new Image();
  const surface = document.createElement('canvas');
  surface.className = 'oven';
  const ctx = surface.getContext('2d');
  root.appendChild(surface);
  let requested = false, size = 0, last = -1;
  return {
    prepare(schedule) {
      if (requested || !ctx) return;
      requested = true;
      img.onload = () => {
        size = img.naturalWidth / 3;
        surface.width = surface.height = size;
        schedule();
      };
      img.src = root.dataset.oven;
    },
    paint(heat) {
      if (!size) {
        // Keep the links usable while loading, including on a failed request.
        root.style.setProperty('--pending',heat);
        return;
      }
      if (last !== heat) {
        const sample = heat * 8, low = Math.floor(sample), mix = sample - low;
        ctx.clearRect(0,0,size,size);
        const layer = (i,weight) => {
          ctx.globalAlpha = weight;
          ctx.drawImage(img,(i%3)*size,Math.floor(i/3)*size,size,size,0,0,size,size);
        };
        ctx.globalCompositeOperation = 'source-over';
        layer(low,1-mix);
        if (mix > 0) {
          ctx.globalCompositeOperation = 'lighter';
          layer(low+1,mix);
        }
        ctx.globalAlpha = 1;
        last = heat;
      }
      root.classList.add('sampled');
    }
  };
}

// A single position drives both marks. The center is hot, the entry and
// exit are cool. There is deliberately no history, timer or scroll snapping.
function ovenHeat(y) {
  const smooth = (a,b) => {
    const x = Math.max(0,Math.min(1,(y-a)/(b-a)));
    return x*x*(3-2*x);
  };
  return smooth(.105,.43)*(1-smooth(.57,.895));
}

export function mountBakery(motion) {
  const touch = matchMedia('(hover:none),(pointer:coarse),(max-width:760px),(max-width:1023px) and (max-height:600px)');
  const social = document.getElementById('social');
  const grid = social.querySelector('.social-grid');
  const marks = [...grid.querySelectorAll('.bread')];
  const header = document.getElementById('topbar'), dock = document.getElementById('dock');
  const ovens = marks.map(oven);
  let nearby = false, pending = 0;
  function paint() {
    pending = 0;
    if (!touch.matches || !nearby || document.hidden) return;
    const viewport = window.visualViewport;
    const top = header.offsetHeight + (viewport?.offsetTop || 0);
    const exposed = Math.max(1,(viewport?.height || innerHeight) - header.offsetHeight - dock.offsetHeight);
    const box = marks[0].getBoundingClientRect();
    const heat = ovenHeat((box.top + box.height/2 - top) / exposed);
    grid.style.setProperty('--bake',String(heat));
    for (const mark of ovens) mark.paint(heat);
  }
  function schedule() {
    if (touch.matches && nearby && !pending) pending = requestAnimationFrame(paint);
  }
  function syncMode() {
    social.toggleAttribute('data-scrub',touch.matches);
    if (!touch.matches || !nearby) return;
    for (const mark of ovens) mark.prepare(schedule);
    schedule();
  }
  const watch = new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    syncMode();
  }, {rootMargin:'760px 0px'});
  watch.observe(grid);
  const sizes = new ResizeObserver(schedule);
  for (const node of [grid, document.body, header, dock]) sizes.observe(node);
  for (const view of [window,window.visualViewport]) {
    view?.addEventListener('scroll',schedule,{passive:true});
    view?.addEventListener('resize',schedule,{passive:true});
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pageshow',schedule);
  touch.addEventListener('change',syncMode);
  syncMode();

  // Desktop hover and keyboard retain the continuous procedural renderer.
  for (const link of grid.querySelectorAll('.social-tile')) {
    const root = link.querySelector('.bread'),
      surface = root.querySelector('canvas:not(.oven)');
    let hover = false,
      key = false,
      goal = 0,
      temperature = 0,
      render,
      raf = 0,
      start = 0,
      from = 0,
      duration = 1;
    function frame(stamp) {
      raf = 0;
      const t = Math.min(1, Math.max(0, (stamp - start) / duration));
      temperature = from + (goal - from) * t * t * (3 - 2 * t);
      if (t >= 1) {
        root.classList.remove('live');
        return;
      }
      render(temperature);
      root.classList.add('live');
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      if (touch.matches) {
        cancelAnimationFrame(raf);
        link.classList.remove('baking');
        root.classList.remove('live');
        goal = temperature = 0;
        hover = key = false;
        return;
      }
      const next = Number(hover || key);
      if (next === goal && !motion.matches) return;
      goal = next;
      cancelAnimationFrame(raf);
      link.classList.toggle('baking', !!goal);
      if (!motion.matches && render === undefined) {
        try {
          surface.width = surface.height = Math.min(
            560,
            Math.max(332, Math.round(root.clientWidth * devicePixelRatio))
          );
          render = breadPainter(surface, link.id) || null;
          root.classList.toggle('ready', !!render);
        } catch {
          render = null;
        }
      }
      if (!render || motion.matches) {
        root.classList.remove('live');
        temperature = goal;
        return;
      }
      from = temperature;
      start = performance.now();
      duration = (goal ? 930 : 620) * Math.max(0.14, Math.abs(from - goal));
      frame(start);
    }
    surface.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      render = null;
      root.classList.remove('live', 'ready');
    });
    surface.addEventListener('webglcontextrestored', () => {
      render = undefined;
    });
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        hover = true;
        sync();
      }
    });
    link.addEventListener('pointerleave', () => {
      hover = false;
      sync();
    });
    link.addEventListener('focus', () => {
      key = link.matches(':focus-visible');
      sync();
    });
    link.addEventListener('blur', () => {
      key = false;
      sync();
    });
    touch.addEventListener('change', sync);
    motion.addEventListener('change', sync);
  }
}
