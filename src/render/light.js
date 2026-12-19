// How light falls in the house. Every Lambert surface (furniture, walls, planes) gets the same treatment:
// sun through the real windows, soft light all round, darker corners, the plane's shadow straight below it.
// All of it is worked out in the shader from the house plan, so it costs no textures and no extra passes.
import { ROOMS, DOORS, CEILING } from '../world/house.js';

/** Where the sun stands: south-west, in the afternoon. */
export const SUN = (() => { const v = [-0.52, 0.56, 0.62], l = Math.hypot(...v); return v.map((a) => a / l); })();

// Windows the light comes through: [side, middle along the wall, width, bottom, top]. Side by side with shell.js.
const PANES = {
  living: [['west', -12], ['west', 14], ['north', -22], ['north', 4], ['south', -23], ['south', 23], ['south', 0, 24, 0, 21]],
  hall: [['south', 45, 9]],
  kitchen: [['east', -14], ['east', 10], ['north', 90], ['south', 80, 18, 10, 22]],
  bedroom: [['west', -66], ['west', -44], ['east', -66], ['east', -44], ['north', 45]],
};
export const box = (id) => { const r = ROOMS[id]; return { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 }; };
const WALL = { west: ['x', 'x0', -1], east: ['x', 'x1', 1], north: ['z', 'z0', -1], south: ['z', 'z1', 1] };
export const openings = Object.entries(PANES).flatMap(([room, list]) => list.map(([side, c, w = 13, y0 = 10, y1 = 20]) => { const [axis, edge, sign] = WALL[side]; return { room, axis, sign, at: box(room)[edge], c, w, y0, y1, open: w > 13 }; }));

const f = (n) => (n < 0 ? `(${n.toFixed(3)})` : Number(n).toFixed(3)), indoors = Object.keys(PANES);
const pane = (o) => { const u = o.axis === 'x' ? 'q.z' : 'q.x'; return `o=max(o,pane(vec2(${u}-${f(o.c)},q.y-${f((o.y0 + o.y1) / 2)}),vec2(${f(o.w / 2)},${f((o.y1 - o.y0) / 2)}),s*t,${o.open ? '0.' : '1.'}));`; };
const seen = (id) => ['x', 'z'].flatMap((axis) => [-1, 1].map((sign) => { const l = openings.filter((o) => o.room === id && o.axis === axis && o.sign === sign); return l.length ? `if(d.${axis}*${f(sign)}>.02){float t=(${f(l[0].at)}-p.${axis})/d.${axis};vec3 q=p+d*t;${l.map(pane).join('')}}` : ''; })).join('');

/** GLSL: how much of an opening is seen from p towards d. 1 in the open air. */
export const GLSL_OPEN = `
float pane(vec2 q,vec2 h,float s,float bars){s=max(s,.02);vec2 e=smoothstep(-s,s,h-abs(q));float m=e.x*e.y;vec2 b=smoothstep(.15,.15+s,abs(q));return m*mix(1.,b.x*b.y*.9+.1,bars);}
int roomAt(vec3 p){return p.z>30.?4:p.z<-30.?3:p.x<35.?0:p.x<55.?1:2;}
float openAt(vec3 p,vec3 d,float s,int room){float o=0.;
${indoors.map((id, i) => `${i ? 'else ' : ''}if(room==${{ living: 0, hall: 1, kitchen: 2, bedroom: 3 }[id]}){${seen(id)}}`).join('\n')}
else o=d.y>0.?1.:0.;return o;}`;

const B = ['living', 'hall', 'kitchen', 'bedroom', 'garden'].map((id) => { const b = box(id); return `vec4(${[b.x0, b.x1, b.z0, b.z1].map(f).join()})`; });
const HOUSE = `
varying vec3 vHouse;
uniform vec3 uSun,uKey,uSky,uGround,uLampAt[2],uLampHue[2];uniform vec4 uPlane,uPose;uniform float uTime,uRim,uGloss;
const vec3 SUN=vec3(${SUN.map(f).join()});
${GLSL_OPEN}
float corner(float d,float n){return .42*exp(-max(d,0.)*.42)*clamp(1.-n,0.,1.);}
float corners(vec3 p,vec3 n,int r){
  vec4 b=r==0?${B[0]}:r==1?${B[1]}:r==2?${B[2]}:r==3?${B[3]}:${B[4]};
  float o=corner(p.y,n.y);
  if(r==4)return 1.-o-corner(p.z-b.z,n.z)*step(p.y,26.);
  vec4 w=vec4(corner(p.x-b.x,n.x),corner(b.y-p.x,-n.x),corner(p.z-b.z,n.z),corner(b.w-p.z,-n.z));
  o+=corner(${f(CEILING)}-p.y,-n.y);
  return max(.35,1.-o-w.x-w.y-w.z-w.w);}
// The plane seen from above: body, wing, tail.
float shape(vec2 q,float bank){vec2 a=abs(q-vec2(0.,.06))-vec2(.66*bank,.13),c=abs(q+vec2(0.,.45))-vec2(.24*bank,.05);q.y-=clamp(q.y,-.42,.36);
  return min(length(q)-.13,min(length(max(a,0.))+min(max(a.x,a.y),0.),length(max(c,0.))+min(max(c.x,c.y),0.))-.04);}
`;
// Replaces three's own light loop for Lambert.
const LIT = `
vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vViewPosition);vec3 wv=inverseTransformDirection(vd,viewMatrix);
int room=roomAt(vHouse+wn*.4);
#ifdef WAVES
float up=step(.7,wn.y);{vec2 q=vHouse.xz;float t=uTime;
vec2 w=vec2(cos(q.x*1.7+t*1.6+sin(q.y*1.1+t)*1.2),cos(q.y*1.9-t*1.3+sin(q.x*1.3-t*.7)*1.2))+.6*vec2(cos(q.x*4.1-t*2.7+q.y*2.),cos(q.y*4.7+t*2.3-q.x*1.6));
wn=normalize(wn+vec3(w.x,0.,w.y)*.085*up);diffuseColor.rgb*=1.+up*.16*(w.x+w.y)*.5;}
#endif
float sh=1.;
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
if(receiveShadow){DirectionalLightShadow q=directionalLightShadows[0];vec4 c=vDirectionalShadowCoord[0];sh=getShadow(directionalShadowMap[0],q.shadowMapSize,q.shadowIntensity,q.shadowBias,q.shadowRadius,c);
vec2 e=abs(c.xy/c.w*2.-1.);sh=mix(sh,1.,smoothstep(.78,.98,max(e.x,e.y)));}
#endif
float nl=dot(wn,SUN),ao=corners(vHouse,wn,room);
float beam=nl>-.1?openAt(vHouse+wn*.05,SUN,.022,room):0.;
float wrap=clamp(nl*.62+.38,0.,1.);
vec3 lit=uSun*beam*smoothstep(-.06,1.,nl)*sh+uKey*wrap*wrap*mix(.35,1.,sh)*ao;
lit+=mix(uGround,uSky,wn.y*.5+.5)*ao*mix(.8,1.,sh);
for(int i=0;i<2;i++){vec3 l=uLampAt[i]-vHouse;float d2=dot(l,l);lit+=uLampHue[i]*(clamp(dot(wn,l)/sqrt(d2+.01)*.7+.3,0.,1.)/(1.+d2*.022));}
float face=clamp(dot(wn,wv),0.,1.),edge=1.-face;bool hero=uRim>.6;
if(hero)lit=max(lit*.6+vec3(.36),vec3(.98,.97,.95)*(.74+.16*face+.14*wn.y));     // the plane is never dark: lemon stays lemon from every side
vec3 shine=uSky*uRim*edge*edge*edge*(wn.y*.4+.6);
if(uGloss>0.&&wn.y>-.3){vec3 r=reflect(-wv,wn);float fr=uGloss*(.16+.84*edge*edge*edge);shine+=(openAt(vHouse+wn*.05,r,.05,room)*vec3(1.,.95,.84)*1.1+uSky*.18)*fr;}
#ifdef WAVES
{vec3 h=normalize(wv+SUN);vec2 c=floor(vHouse.xz*3.);float n=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5);vec2 k=fract(vHouse.xz*3.)-.5;
float tw=pow(max(0.,sin(uTime*(1.5+n*2.5)+n*40.)),18.);shine+=up*vec3(1.)*(tw*smoothstep(.34,.0,length(k))*1.6*step(.45,n)+pow(max(dot(wn,h),0.),90.)*1.2);}
#endif
// Straight below the plane, on whatever is there. Softer with height, never gone. A pale edge keeps it clear on dark ground.
float drop=uPlane.y-vHouse.y;
if(!hero&&uPlane.w>0.&&drop>.05&&vHouse.y>uPose.w-.7&&wn.y>.15){vec2 d=vHouse.xz-uPlane.xz;float size=1.+drop*.035;
if(dot(d,d)<5.*size){vec2 q=vec2(d.x*uPose.y-d.y*uPose.x,-d.x*uPose.x-d.y*uPose.y)/size;float s=.05+min(drop,14.)*.02,k=shape(q,uPose.z);
float a=(1.-smoothstep(-s,s,k))*uPlane.w,halo=smoothstep(-s,s,k)*(1.-smoothstep(s,s+.16,k))*uPlane.w;lit*=1.-a*mix(.74,.56,min(drop/12.,1.));shine=shine*(1.-a)+vec3(.8,.95,1.)*halo*.07;}}
reflectedLight.directDiffuse=diffuseColor.rgb*lit+shine;
`;

/** Gives every Lambert material, also those made elsewhere, the light of the house. */
export function lightHouse(THREE, shared) {
  const own = { rim: 0, gloss: 0 };
  THREE.MeshLambertMaterial.prototype.onBeforeCompile = function house(shader) {
    const u = this.userData, at = shader.uniforms; Object.assign(at, shared); at.uRim = { value: u.rim ?? own.rim }; at.uGloss = { value: u.gloss ?? own.gloss };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHouse;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 hp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhp=instanceMatrix*hp;\n#endif\nvHouse=(modelMatrix*hp).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${HOUSE}`)
      .replace('#include <lights_lambert_fragment>', '').replace('#include <lights_fragment_begin>', LIT).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');
  };
  THREE.MeshLambertMaterial.prototype.customProgramCacheKey = () => 'house';
  // Bright parts roll off softly, colours stay colours.
  const key = 'tonemapping_pars_fragment', from = /vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/;
  THREE.ShaderChunk[key] = THREE.ShaderChunk[key].replace(from, `vec3 CustomToneMapping( vec3 color ) {
	vec3 c=color*toneMappingExposure;const float a=.58;
	c=mix(c,a+(1.-a)*(1.-exp(-(c-a)/(1.-a))),step(a,c));
	float g=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(g),c,1.14),0.);
	return clamp(mix(c,c*c*(3.-2.*c),.22),0.,1.);
}`);
}

// Each room's light: sun patches, soft light from the sun's side, from above, bounced from the floor; fog; a lamp.
export const MOODS = {
  living:  { sun: ['#FFDCA6', 1.8], key: ['#FFE9CC', 0.36], sky: ['#FFF8EE', 0.66], ground: ['#FFF1E0', 0.88], fog: ['#FFEFD8', 0.002], exposure: 1, air: 1 },
  kitchen: { sun: ['#FFEDC4', 1.6], key: ['#FFF6E2', 0.36], sky: ['#F2FBFC', 0.7], ground: ['#FFFBEC', 0.92], fog: ['#EAF8F4', 0.0018], exposure: 1, air: 0.8 },
  bedroom: { sun: ['#FFB47C', 1.7], key: ['#FFCBA4', 0.36], sky: ['#E3DAF8', 0.62], ground: ['#FFDCC2', 0.72], fog: ['#EBC6CC', 0.0024], exposure: 1.03, air: 1, lamp: ['#FFC27A', 1.0, 45, 17, -55] },
  hall:    { sun: ['#FFDFA8', 1.6], key: ['#FFEFD8', 0.36], sky: ['#F8FAF4', 0.68], ground: ['#FFF2DC', 0.9], fog: ['#F8F2E4', 0.002], exposure: 1.02, air: 1 },
  garden:  { sun: ['#FFEBBE', 1.02], key: ['#FFF6DE', 0.22], sky: ['#D6ECFF', 0.62], ground: ['#EEF4E6', 0.78], fog: ['#CDEBFA', 0.0017], exposure: 1.02, air: 0.3 },
};
