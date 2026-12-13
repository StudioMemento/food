// Procedural material for Memento Food. All three surfaces use this colour response.
export const flame = `const vec3 amber=vec3(.97647,.45098,.08627);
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

// Heat colour is shared by the edge lights, the highlights and the pointer wake.
vec3 temperature(float h) {
  h=max(h,0.);
  float h2=h*h;
  return ember*h*.80+amber*h2*.8+vec3(1.,.88,.55)*h2*h2*.42;
}
mat2 rotateBy(float a){
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
// The same coherent deformation is sampled in Cartesian coordinates at all
// scales. Two stages of advection draw strands around the slower billows.
vec3 convection(vec2 p,float t){
  p.y-=.13*t;
  float a=mist(p+vec2(.65,5.953));
  float b=mist(1.63*p+vec2(2.4*a,-.104*t));
  float flow=(a-.5)*.8+(b-.5)*.51;
  float c=mist(p*vec2(2.07,1.8)+vec2(5.*flow,-.19*t)+b*2.7);
  return vec3(flow,b-.5,c-.5);
}
float filament(float a){
  float f=max(0.,1.-abs(a)*2.);
  f*=f;f*=f;
  return f*f;
}
vec4 emitLight(vec3 light){
  float peak=max(light.r,max(light.g,light.b));
  float dither=(hash(gl_FragCoord.xy)-.5)/255.;
  light=clamp(light+dither*smoothstep(.001,.02,peak),0.,1.);
  return vec4(light,max(light.r,max(light.g,light.b)));
}
`;
