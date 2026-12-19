// What floats: one mesh for every particle, flames, wing-tip trails, beams of sun and the dust in them.
import { createPool, KIND } from './pool.js';
import { GLSL_OPEN, openings, SUN } from './light.js';

const MAX = 260, FIRES = 8;
// Colours leave these shaders as they are written here (sRGB), with alpha already in them: alpha 0 adds light, alpha 1 covers.
export const ghost = (THREE, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...o });
const live = (THREE, array, n) => { const a = new THREE.InstancedBufferAttribute(array, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
const card = (THREE, x0, x1, y0, y1) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
export const still = (o, order, name) => { o.frustumCulled = false; o.renderOrder = order; o.name = name; o.matrixAutoUpdate = false; return o; };

export function createParticles(THREE) {
  const pool = createPool(MAX), geo = card(THREE, -1, 1, -1, 1), at = [pool.pos, pool.tint, pool.info].map((a) => live(THREE, a, 4));
  ['at', 'tint', 'info'].forEach((n, i) => geo.setAttribute(n, at[i]));
  const mesh = still(new THREE.Mesh(geo, ghost(THREE, {
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 at,tint,info;varying vec2 q;varying vec4 c,k;
void main(){q=position.xy;c=tint;k=info;float s=sin(info.y),o=cos(info.y);vec2 r=q;
if(info.x>1.5&&info.x<2.5){vec3 e=vec3(q.x*.6,q.y,0.);e.yz=mat2(o,s,-s,o)*e.yz;e.xz=mat2(cos(info.w*6.+info.y*.4),sin(info.w*6.+info.y*.4),-sin(info.w*6.+info.y*.4),cos(info.w*6.+info.y*.4))*e.xz;k.y=.75+.25*abs(o);gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+e*at.w,1.);}
else if(info.x>4.5&&info.x<5.5)gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(q.x,0.,q.y)*at.w,1.);
else gl_Position=projectionMatrix*(viewMatrix*vec4(at.xyz,1.)+vec4(r*at.w,0.,0.));}`,
    fragmentShader: `varying vec2 q;varying vec4 c,k;
void main(){float d=length(q),a=0.;vec3 o=c.rgb;float add=0.;
if(k.x<.5||(k.x>2.5&&k.x<3.5)){if(d>1.)discard;vec2 w=q+.14*vec2(sin(q.y*5.+k.w*30.),sin(q.x*5.+k.w*50.));a=(1.-smoothstep(.35,1.,length(w)))*c.a;o=mix(o*vec3(.8,.76,.8),o,smoothstep(-.7,.5,q.y-q.x*.4));}
else if(k.x<1.5){if(d>1.)discard;a=c.a*(1.-smoothstep(.86,1.,d));o=mix(o*.72,o,smoothstep(.95,.5,d));o=mix(o,vec3(1.),smoothstep(.34,.2,length(q-vec2(-.3,.35)))+.5*smoothstep(.9,.3,length(q-vec2(.1,-.35)))*.7);}
else if(k.x<2.5){a=c.a;o*=k.y;}
else if(k.x<4.5){if(d>1.)discard;a=c.a*(1.-smoothstep(.3,1.,d));add=.8;}
else if(k.x<5.5){if(d>1.)discard;float e=smoothstep(.82,.91,d)*(1.-smoothstep(.93,1.,d));a=c.a*e;}
else{vec2 p=abs(q);a=c.a*max(0.,1.-smoothstep(0.,.14,p.x*p.y*4.+d*.1))*(1.-smoothstep(.5,1.,d));add=1.;}
gl_FragColor=vec4(o*a,a*(1.-add));}`,
  })), 14, 'particles');
  return { mesh, pool, update(dt) { pool.step(dt); geo.instanceCount = pool.count; mesh.visible = pool.count > 0; if (pool.count) for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, pool.count * 4); a.needsUpdate = true; } } };
}

export function createFires(THREE, time) {
  const geo = card(THREE, -2.2, 2.2, -1.1, 3.3), place = new Float32Array(FIRES * 4), state = new Float32Array(FIRES * 4), a = live(THREE, place, 4), b = live(THREE, state, 4); geo.setAttribute('at', a); geo.setAttribute('state', b);
  const list = Array.from({ length: FIRES }, () => ({ id: null, x: 0, y: 0, z: 0, size: 1, life: 0, out: false, seed: 0, tick: 0 }));
  const mesh = still(new THREE.Mesh(geo, ghost(THREE, {
    uniforms: { uTime: time },
    vertexShader: `attribute vec4 at,state;varying vec2 q;varying vec2 s;
void main(){q=position.xy;s=state.xy;vec3 v=cameraPosition-at.xyz;vec2 r=normalize(vec2(v.z,-v.x)+1e-5);vec3 p=at.xyz+vec3(r.x*q.x,q.y,r.y*q.x)*at.w;p+=normalize(v)*.25*at.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 q;varying vec2 s;
float tongue(vec2 p,float h,float w){float u=clamp(p.y/h,0.,1.);return p.y<0.||p.y>h?-1.:w*pow(u+.03,.42)*pow(1.-u,.85)*1.7-abs(p.x);}
void main(){float t=uTime+s.y*9.;float L=s.x;vec2 p=q/max(L,.05);if(L<.02)discard;
float y=max(p.y,0.);p.x+=(sin(y*3.1-t*8.)*.10+sin(y*5.7-t*13.+1.)*.05)*y;
float h=1.95+.22*sin(t*9.)+.12*sin(t*23.);
float a=tongue(p,h,.50);
a=max(a,tongue(p-vec2(-.40+.05*sin(t*5.),.02),1.18+.28*sin(t*7.+2.),.30));a=max(a,tongue(p-vec2(.42+.05*sin(t*6.),.02),1.05+.3*sin(t*8.+4.),.28));
float b=tongue(p-vec2(0.,.06),h*.68,.34),c=tongue(p-vec2(0.,.08),h*.38,.21);
vec3 o=mix(vec3(.93,.22,.10),vec3(1.,.47,.10),smoothstep(.02,.16,a));o=mix(o,vec3(1.,.80,.22),smoothstep(-.02,.07,b));o=mix(o,vec3(1.,.98,.80),smoothstep(-.02,.06,c));
float m=smoothstep(-.01,.035,a);float g=exp(-dot(q-vec2(0.,.75),q-vec2(0.,.75))*1.15)*(.50+.06*sin(t*11.))*L;g*=smoothstep(2.15,1.3,max(abs(q.x),abs(q.y-1.1)));
gl_FragColor=vec4(o*m+vec3(1.,.50,.16)*g*(1.-m),m);}`,
  })), 10, 'fires');
  return {
    mesh, list,
    light(id, p) { const f = list.find((q) => q.id === id) || list.find((q) => q.id === null); if (!f) return; if (f.id !== id) { f.life = 0.01; f.seed = (p.x * 0.37 + p.z * 0.71) % 1; } f.id = id; f.out = false; f.x = p.x; f.y = p.y; f.z = p.z; f.size = Math.min(2.4, Math.max(0.7, p.size ?? (p.r || 3) * 0.42)); return f; },
    out(id) { const f = list.find((q) => q.id === id && !q.out); if (f) f.out = true; return f; },
    clear() { for (const f of list) { f.id = null; f.life = 0; } },
    update(dt) {
      let n = 0;
      for (const f of list) {
        if (f.id === null) continue; f.life += ((f.out ? 0 : 1) - f.life) * (1 - Math.exp(-dt * (f.out ? 5 : 4))); if (f.out && f.life < 0.03) { f.id = null; f.life = 0; continue; }
        place.set([f.x, f.y, f.z, f.size], n * 4); state[n * 4] = f.life; state[n * 4 + 1] = f.seed; n++;
      }
      geo.instanceCount = n; mesh.visible = n > 0; a.needsUpdate = b.needsUpdate = n > 0;
    },
  };
}

/** Two ribbons from the wing tips, in turns and with boost. */
export function createTrails(THREE) {
  const N = 30, verts = N * 4, pos = new Float32Array(verts * 3), way = new Float32Array(verts * 4), index = [], keep = new Float32Array(N * 8), LIFE = 0.75;       // keep: left xyz, right xyz, strength, age
  for (let w = 0; w < 2; w++) for (let i = 0; i + 1 < N; i++) { const k = (w * N + i) * 2; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const geo = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), b = new THREE.BufferAttribute(way, 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', a); geo.setAttribute('way', b); geo.setIndex(index);
  const mesh = still(new THREE.Mesh(geo, ghost(THREE, {
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 way;varying float s,e;void main(){s=abs(way.w);e=sign(way.w);vec3 v=cameraPosition-position;float d=length(v);v/=d;s*=smoothstep(1.2,5.5,d);vec3 n=cross(way.xyz,v);float l=length(n);vec3 p=position+(l>1e-4?n/l:vec3(0.))*e*(.03+.035*(1.-min(s,1.)))*step(.011,abs(way.w));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float s,e;void main(){float a=max(s-.01,0.)*(1.-e*e*.8)*.85;gl_FragColor=vec4(vec3(1.)*a,a*.8);}`,
  })), 11, 'trails');
  const turn = new THREE.Euler(0, 0, 0, 'YXZ'), tip = new THREE.Vector3(); let head = 0, since = 0, strong = 0, any = 0, lx = 0, lz = 0;
  return {
    mesh, clear() { keep.fill(0); strong = any = 0; mesh.visible = false; },
    update(dt, s) {
      const want = s && s.mode === 'air' ? Math.min(1, Math.max(0, (Math.abs(s.roll) - 0.38) * 2.1) + (s.boost || 0) * 0.85) : 0; strong += (want - strong) * (1 - Math.exp(-dt * 7));
      if (s && Math.hypot(s.x - lx, s.z - lz) > 5) keep.fill(0); if (s) { lx = s.x; lz = s.z; }
      since += dt; if (since > LIFE / (N - 2)) { since = 0; head = (head + 1) % N; } any = 0;
      for (let i = 0; i < N; i++) keep[i * 8 + 7] += dt;
      if (s) { const k = head * 8; turn.set(s.pitch, s.heading, -s.roll); for (let w = 0; w < 2; w++) { tip.set(w ? 0.68 : -0.68, 0.02, 0.06).applyEuler(turn); keep[k + w * 3] = s.x + tip.x; keep[k + w * 3 + 1] = s.y + tip.y; keep[k + w * 3 + 2] = s.z + tip.z; } keep[k + 6] = strong; keep[k + 7] = 0; }
      for (let w = 0; w < 2; w++) for (let i = 0; i < N; i++) {
        const k = ((head - i + N) % N) * 8, j = ((head - Math.max(0, i - 1) + N) % N) * 8, l = ((head - Math.min(N - 1, i + 1) + N) % N) * 8, o = w * 3, v = (w * N + i) * 2, power = keep[k + 6] * Math.max(0, 1 - keep[k + 7] / LIFE) * (keep[l + 7] > LIFE * 1.5 || keep[l + 6] === 0 ? 0 : 1) * (i === 0 ? 0.4 : 1); any = Math.max(any, power);
        for (let e = 0; e < 2; e++) { const p = (v + e) * 3, q = (v + e) * 4; for (let c = 0; c < 3; c++) { pos[p + c] = keep[k + o + c]; way[q + c] = keep[j + o + c] - keep[l + o + c]; } way[q + 3] = (power + 0.01) * (e ? 1 : -1); }
      }
      mesh.visible = any > 0.02; if (mesh.visible) a.needsUpdate = b.needsUpdate = true;
    },
  };
}

/** Beams of sun from the windows, and the dust that shines in them. */
export function createSunAir(THREE, shared) {
  const p = [], u = [], n = [], idx = [], len = Math.hypot(SUN[0], SUN[2]), side = [SUN[2] / len, 0, -SUN[0] / len], air = { value: 1 }, n3 = 130;
  for (const o of openings) {
    if ((o.axis === 'x' ? SUN[0] : SUN[2]) * o.sign <= 0) continue;
    const count = Math.round(o.w / 2.6), far = o.y1 / SUN[1];
    for (let i = 0; i < count; i++) {
      const c = o.c + ((i + 0.5) / count - 0.5) * o.w, k = p.length / 3, x = o.axis === 'x' ? o.at : c, z = o.axis === 'x' ? c : o.at;
      for (const [t, y, v] of [[0, o.y0, 0], [0, o.y1, 1], [far, o.y0, 0], [far, o.y1, 1]]) { p.push(x - SUN[0] * t, y - SUN[1] * t, z - SUN[2] * t); u.push(t / far, v); n.push(...side); }
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', f(p, 3)); g.setAttribute('uv', f(u, 2)); g.setAttribute('normal', f(n, 3)); g.setIndex(idx);
  const uniforms = { uTime: shared.uTime, uSun: shared.uSun, uAir: air }, beams = still(new THREE.Mesh(g, ghost(THREE, {
    side: THREE.DoubleSide, uniforms,
    vertexShader: 'varying vec2 q;varying float f;void main(){q=uv;vec3 v=cameraPosition-position;float d=length(v);f=abs(dot(v/d,normal));f=f*f*smoothstep(2.,9.,d);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uSun;uniform float uAir,uTime;varying vec2 q;varying float f;void main(){float a=smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y)*pow(1.-q.x,1.3)*f*.055*uAir;gl_FragColor=vec4(sqrt(uSun/1.5)*a,0.);}',
  })), 5, 'beams');
  const at = new Float32Array(n3 * 3); for (let i = 0; i < at.length; i++) at[i] = (Math.sin(i * 127.1) * 43758.5453) % 1;
  const d = new THREE.BufferGeometry(); d.setAttribute('position', f(at, 3));
  const dust = still(new THREE.Points(d, ghost(THREE, {
    uniforms: { ...uniforms, uSize: { value: 700 } },
    vertexShader: `uniform float uTime,uSize;varying float a;${GLSL_OPEN}
void main(){const float L=26.;vec3 b=position*L+vec3(sin(uTime*.31+position.y*40.),-uTime*.35+sin(uTime*.2+position.x*30.),cos(uTime*.27+position.x*40.));vec3 p=cameraPosition+(fract((b-cameraPosition)/L+.5)-.5)*L;
a=p.y<.1||p.y>26.||p.z>30.?0.:openAt(p,vec3(${SUN.map((v) => v.toFixed(3)).join()}),.03,roomAt(p));vec4 v=viewMatrix*vec4(p,1.);a*=smoothstep(13.,8.,-v.z)*smoothstep(.6,2.,-v.z)*(.6+.4*sin(uTime*2.+position.z*50.));gl_Position=projectionMatrix*v;if(a<.02)gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=min(uSize*.055/max(-v.z,.5),14.);}`,
    fragmentShader: 'uniform vec3 uSun;uniform float uAir;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float m=(1.-smoothstep(.1,1.,d))*a*uAir*.75;gl_FragColor=vec4(vec3(1.,.93,.76)*m,m*.3);}',
  })), 6, 'dust');
  return { beams, dust, set(v, height) { air.value = v; beams.visible = dust.visible = v > 0.05; dust.material.uniforms.uSize.value = height; } };
}
export { KIND };
