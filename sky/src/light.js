// One sun, one sky, one haze, shared by everything that is drawn.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(-0.78, 0.31, 0.42).normalize();
export const uniforms = { uSun: { value: SUN }, uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uGrid: { value: null }, uFire: { value: null }, uFireBox: { value: new THREE.Vector4() }, uSmoke: { value: 0 }, uPlane: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlaneDir: { value: new THREE.Vector2(0, 1) } };
export const GLSL = /* glsl */`
uniform vec3 uSun, uEye; uniform float uTime, uSmoke;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float cloudy(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
const vec3 SUNLIGHT=vec3(1.62,1.12,.70), SKYLIGHT=vec3(.36,.46,.62), BOUNCE=vec3(.20,.16,.12);
vec3 skyBase(vec3 d){
  float y=max(d.y,0.), s=max(dot(d,uSun),0.);
  vec3 c=mix(vec3(.93,.76,.58),vec3(.52,.68,.80),smoothstep(0.,.22,y)); c=mix(c,vec3(.17,.36,.63),smoothstep(.12,.85,y));
  c=mix(c,vec3(1.,.70,.40),pow(s,5.)*.55*(1.-y)); c+=vec3(1.,.72,.42)*pow(s,42.)*.55;
  return mix(c,vec3(.52,.34,.22),uSmoke*.55*(1.-y*.8));
}
vec3 haze(vec3 c, vec3 p){ vec3 v=p-uEye; float l=length(v); vec3 d=v/l; float f=1.-exp(-pow(l*.00021,1.35)); return mix(c,skyBase(vec3(d.x,max(d.y,.015),d.z)),f); }
vec3 film(vec3 c){ c*=1.06; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;
/** A drawn colour chosen by eye, turned into light. */
export const lin = (hex) => new THREE.Color(hex);
export function sky() {
  const m = new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: GLSL + /* glsl */`varying vec3 d; void main(){ vec3 v=normalize(d); vec3 c=skyBase(v); float s=max(dot(v,uSun),0.);
      if(v.y>.015){ vec2 q=v.xz/(v.y+.09)*1.15+uTime*vec2(.0035,.002); float n=cloudy(q*vec2(1.,1.5)), k=smoothstep(.50,.80,n)*smoothstep(.015,.16,v.y); float lit=clamp((n-cloudy(q*vec2(1.,1.5)+uSun.xz*.16))*3.2+.55,0.,1.);
        vec3 cl=mix(vec3(.56,.52,.60),vec3(1.25,1.02,.80),lit)+vec3(1.,.6,.3)*pow(s,8.)*.6; c=mix(c,cl,k*.82); }
      c+=vec3(9.,6.2,3.4)*smoothstep(.99945,.9998,s)*(1.-uSmoke*.7); gl_FragColor=vec4(film(c),1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
