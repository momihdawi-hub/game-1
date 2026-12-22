// One sun, one sky, one set of colours, shared by everything that is drawn. A bright storybook day: clean shapes, two tones, no grit.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(-0.62, 0.60, 0.50).normalize();
export const uniforms = { uSun: { value: SUN }, uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uGrid: { value: null }, uFire: { value: null }, uFireBox: { value: new THREE.Vector4() }, uSmoke: { value: 0 }, uPlane: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlaneDir: { value: new THREE.Vector2(0, 1) } };
export const GLSL = /* glsl */`
uniform vec3 uSun, uEye; uniform float uTime, uSmoke;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 S(float r,float g,float b){ return pow(vec3(r,g,b),vec3(2.2)); }                       // a colour as the eye picks it
const vec3 SUNLIGHT=vec3(.80,.72,.56), SKYLIGHT=vec3(.34,.42,.60), BOUNCE=vec3(.10,.09,.07);
float tone(float d){ return smoothstep(-.04,.10,d)*.62+smoothstep(.40,.58,d)*.38; }         // two clean steps of light
vec3 lit(vec3 c, float t, float up){ return c*(SUNLIGHT*t+SKYLIGHT*(.72+.28*up)+BOUNCE); }
vec3 skyBase(vec3 d){ float y=max(d.y,0.), s=max(dot(d,uSun),0.);
  vec3 c=mix(S(.80,.95,.98),S(.42,.80,.97),smoothstep(0.,.20,y)); c=mix(c,S(.16,.52,.90),smoothstep(.15,.80,y)); c+=vec3(.35,.26,.12)*pow(s,10.);
  return mix(c,S(.85,.58,.42),uSmoke*.6*(1.-y*.8)); }
vec3 haze(vec3 c, vec3 p){ float l=length(p-uEye); return mix(c,mix(S(.62,.87,.98),S(.85,.62,.48),uSmoke*.6),(1.-exp(-l*l*.000000045))*.82); }
vec3 film(vec3 c){ c=c/(1.+max(c-.75,0.)*.55); float g=dot(c,vec3(.3,.6,.1)); c=mix(vec3(g),c,1.06); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;
export function sky() {
  const m = new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: GLSL + /* glsl */`varying vec3 d; void main(){ vec3 v=normalize(d); vec3 c=skyBase(v); float s=dot(v,uSun); c=mix(c,S(1.,.97,.78),smoothstep(.9965,.9972,s)); c+=vec3(.30,.24,.10)*smoothstep(.978,.9965,s)*.6; gl_FragColor=vec4(film(c),1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
/** Fat round clouds, standing still far away. */
export function clouds() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const blob = (dy, col) => { x.fillStyle = col; for (const [a, b, r] of [[110, 175, 46], [170, 140, 62], [245, 112, 80], [325, 135, 66], [395, 170, 48], [250, 178, 60], [330, 184, 44], [175, 186, 42]]) { x.beginPath(); x.arc(a, b + dy, r * (dy ? 0.94 : 1), 0, 7); x.fill(); } }; blob(0, '#c3def2'); x.globalCompositeOperation = 'source-atop'; blob(-16, '#ffffff'); x.fillStyle = '#a9cdea'; x.fillRect(0, 214, 512, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), n = 16, g = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 1), m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (i * 7 % 5) * 0.09, r = 9000 + (i * 37 % 11) * 500, w = 1100 + (i * 53 % 7) * 260; M.compose(new THREE.Vector3(Math.sin(a) * r, 900 + (i * 29 % 9) * 330, Math.cos(a) * r), q.setFromEuler(e.set(0, a + Math.PI, 0)), new THREE.Vector3(w * (i % 2 ? 1 : -1), w, 1)); g.setMatrixAt(i, M); } m.side = THREE.DoubleSide; g.frustumCulled = false; g.renderOrder = -9; return g;
}
