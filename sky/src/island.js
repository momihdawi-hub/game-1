// Ground, sea, forest and town.
import * as THREE from 'three';
import { GLSL, uniforms } from './light.js';
import { ground, normal, fuel, SIZE, STRIP, TOWN, noise, fbm } from './land.js';
import { CELL, W, H, X0, Z0, rng } from './fire.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const FIREMAP = /* glsl */`uniform sampler2D uFire; uniform vec4 uFireBox; vec4 fireAt(vec2 p){ vec2 q=(p-uFireBox.xy)*uFireBox.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return vec4(0.); return texture2D(uFire,q); }`;
const SHADE = /* glsl */`uniform vec4 uPlane; uniform vec2 uPlaneDir; float planeShade(vec3 p){ vec3 q=uPlane.xyz-uSun*((uPlane.y-p.y)/uSun.y); vec2 d=p.xz-q.xz; vec2 l=vec2(dot(d,uPlaneDir),dot(d,vec2(-uPlaneDir.y,uPlaneDir.x))); float h=max(uPlane.y-p.y,0.), b=1.+h*.03; float body=smoothstep(b,-b,max(abs(l.x)-10.,abs(l.y)-1.6)), wing=smoothstep(b,-b,max(abs(l.x-1.5)-2.2,abs(l.y)-14.)), tail=smoothstep(b,-b,max(abs(l.x+9.)-1.2,abs(l.y)-4.5)); return 1.-.62*max(max(body,wing),tail)*exp(-h*.006); }`;

/** What burns, what is burnt and what is wet, as a small picture for the shaders. */
export function fireMap(fire) {
  const data = new Uint8Array(W * H * 4), t = new THREE.DataTexture(data, W, H); t.magFilter = t.minFilter = THREE.LinearFilter;
  uniforms.uFire.value = t; uniforms.uFireBox.value.set(X0, Z0, 1 / (W * CELL), 1 / (H * CELL));
  return () => { for (let k = 0; k < W * H; k++) { data[k * 4] = fire.wood[k] ? (1 - fire.left[k] / fire.wood[k]) * 255 : 0; data[k * 4 + 1] = clamp(fire.heat[k], 0, 1) * 255; data[k * 4 + 2] = clamp(fire.wet[k], 0, 1) * 255; data[k * 4 + 3] = 255; } t.needsUpdate = true; };
}

function plane(n, size) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * n * 3), q = new Float32Array(n * n * 3), f = new Float32Array(n * n), ix = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * size, z = (j / (n - 1) - 0.5) * size * 0.84 + 60, k = j * n + i, m = normal(x, z, 9); p.set([x, ground(x, z), z], k * 3); q.set([m.x, m.y, m.z], k * 3); f[k] = fuel(x, z); if (i && j) { const a = k, b = k - 1, c = k - n, d = k - n - 1; if (Math.max(p[a * 3 + 1], p[b * 3 + 1], p[c * 3 + 1], p[d * 3 + 1]) > -14) ix.push(d, b, c, c, b, a); } } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('wood', new THREE.BufferAttribute(f, 1)); g.setIndex(ix); return g; }

export function land() {
  const s = Math.sin(STRIP.heading), c = Math.cos(STRIP.heading);
  const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uStrip: { value: new THREE.Vector4(STRIP.x, STRIP.z, s, c) }, uTown: { value: new THREE.Vector3(TOWN.x, TOWN.z, TOWN.r) } },
    vertexShader: 'attribute float wood; varying vec3 p,n; varying float w; void main(){ p=position; n=normal; w=wood; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL + FIREMAP + SHADE + /* glsl */`uniform vec4 uStrip; uniform vec3 uTown; varying vec3 p,n; varying float w;
    void main(){ vec3 N=normalize(n); float far=length(p-uEye), a=vnoise(p.xz*.5), b=cloudy(p.xz*.035), d=vnoise(p.xz*2.7), fine=smoothstep(420.,60.,far);
      N=normalize(N+vec3(vnoise(p.xz*.23)-.5,0.,vnoise(p.xz*.23+31.)-.5)*.5*smoothstep(1500.,100.,far)+vec3(a-.5,0.,vnoise(p.xz*.5+9.)-.5)*.35*fine);
      vec3 grass=mix(vec3(.36,.30,.13),vec3(.17,.20,.07),b*1.2-.1+(a-.5)*.4), soil=mix(vec3(.10,.115,.05),vec3(.20,.17,.09),a);
      vec3 rock=mix(vec3(.46,.40,.33),vec3(.27,.235,.21),vnoise(vec2(p.x+p.z,p.y*2.2)*.12)*.7+.3*d), sand=vec3(.62,.51,.35)*(.85+.25*a);
      vec3 c=mix(grass,soil,smoothstep(.15,.5,w)); float steep=1.-n.y; c=mix(c,rock,smoothstep(.13,.30,steep+(b-.5)*.18)); c=mix(sand,c,smoothstep(2.2,6.5,p.y+(b-.5)*4.)); c*=mix(.62,1.,smoothstep(-.2,1.6,p.y+sin(uTime*.5+b*9.)*.35));
      float wood=smoothstep(.2,.55,w)*smoothstep(500.,1300.,far); c=mix(c,vec3(.045,.075,.032)*(.6+.9*b),wood*.8);
      vec2 q=p.xz-uTown.xy; float r=length(q); if(r<uTown.z*.86&&p.y>3.){ float road=min(abs(mod(r+18.,40.)-20.),abs(sin(atan(q.y,q.x)*3.))*r); c=mix(c,vec3(.44,.38,.31)*(.8+.3*a),smoothstep(3.4,2.2,road)); }
      vec2 e=p.xz-uStrip.xy; float al=-e.x*uStrip.z-e.y*uStrip.w, ac=e.x*uStrip.w-e.y*uStrip.z; float on=smoothstep(17.6,16.8,abs(ac))*smoothstep(311.,309.,abs(al));
      if(on>0.){ vec3 t=vec3(.105,.10,.10)*(.8+.35*b+.15*d); t*=1.-.35*smoothstep(5.,0.,abs(abs(ac)-4.))*smoothstep(260.,120.,abs(al)); float mark=step(abs(ac),.45)*step(.5,fract(al/36.))+step(abs(abs(ac)-15.7),.35)+step(abs(abs(al)-290.),12.)*step(.5,fract(ac/3.6))*step(abs(ac),13.); t=mix(t,vec3(.68,.64,.56),clamp(mark,0.,1.)*(.55+.4*a)); c=mix(c,t,on); }
      vec4 f=fireAt(p.xz+(vec2(a,d)-.5)*12.); float ash=smoothstep(.04,.5,f.r+(a-.5)*.3); c=mix(c,mix(vec3(.018),vec3(.13,.125,.12),d*a),ash*.93); c*=1.-.45*f.b;
      float sun=max(dot(N,uSun),0.)*planeShade(p); vec3 L=SUNLIGHT*sun+SKYLIGHT*(.55+.45*N.y)+BOUNCE*(1.-N.y);
      vec3 o=c*L; float glow=f.g*smoothstep(.45,.8,vnoise(p.xz*.9+vec2(uTime*.3,0.)))*(.6+.4*sin(uTime*9.+p.x)); o+=vec3(2.6,.62,.07)*glow+vec3(1.1,.34,.06)*f.g*.32; o+=vec3(1.5,.25,.02)*ash*(1.-f.b)*smoothstep(.72,.9,vnoise(p.xz*1.4))*smoothstep(1.,.55,f.r)*.7;
      gl_FragColor=vec4(film(haze(o,p)),1.); }` });
  const o = new THREE.Mesh(plane(300, 4800), m); o.frustumCulled = false; return o;
}

export function sea() {
  const n = 400, d = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = clamp(255 + ground((i / (n - 1) - 0.5) * SIZE, (j / (n - 1) - 0.5) * SIZE) * 5, 0, 255);
  const depth = new THREE.DataTexture(d, n, n, THREE.RedFormat); depth.magFilter = depth.minFilter = THREE.LinearFilter; depth.unpackAlignment = 1; depth.needsUpdate = true;
  const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uDepth: { value: depth } }, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: GLSL + SHADE + /* glsl */`uniform sampler2D uDepth; varying vec3 p;
    vec2 wave(vec2 q,float t){ float e=.35; float a=vnoise(q+t), b=vnoise(q+vec2(e,0.)+t), c=vnoise(q+vec2(0.,e)+t); return vec2(a-b,a-c)/e; }
    void main(){ vec3 v=p-uEye; float l=length(v); v/=l; float t=uTime;
      vec2 s=wave(p.xz*.022+t*.05,t*.06)*.55+wave(p.xz*mat2(.8,.6,-.6,.8)*.075,t*.16)*.40; s+=wave(p.xz*mat2(.6,-.8,.8,.6)*.27,t*.42)*.30*smoothstep(1400.,150.,l); s+=wave(p.xz*1.05,t*.9)*.20*smoothstep(260.,20.,l);
      vec3 N=normalize(vec3(s.x*.62,1.,s.y*.62)); if(dot(N,-v)<.02) N=normalize(N-v*(.02-dot(N,-v)+.02));
      vec2 u=p.xz/${SIZE.toFixed(1)}+.5; float deep=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?52.:(1.-texture2D(uDepth,u).r)*51.;
      float F=.025+.975*pow(1.-max(dot(N,-v),0.),5.); F*=mix(1.,.62,smoothstep(200.,3000.,l)); vec3 r=reflect(v,N); r.y=abs(r.y); vec3 refl=skyBase(r);
      vec3 body=mix(vec3(.045,.40,.40),vec3(.012,.115,.20),smoothstep(2.,20.,deep)); body=mix(body,vec3(.007,.05,.115),smoothstep(18.,50.,deep)); body=mix(vec3(.50,.46,.31),body,smoothstep(0.,4.5,deep)); body*=.72+.5*max(dot(N,uSun),0.); body+=vec3(.02,.14,.12)*smoothstep(.1,.5,s.x+s.y)*.6;
      vec3 c=mix(body,refl,F); vec3 h=normalize(uSun-v); float g=pow(max(dot(N,h),0.),mix(900.,160.,smoothstep(80.,2500.,l))); c+=vec3(1.,.72,.42)*g*mix(7.,2.2,smoothstep(80.,2500.,l))*(1.-uSmoke*.6);
      c*=mix(.72,1.,planeShade(p)); float k=vnoise(p.xz*.35+t*.2)*.6+vnoise(p.xz*1.3-t*.3)*.4, w=.5+.5*sin(deep*2.1-t*1.1+k*3.); float foam=smoothstep(3.4,.2,deep)*smoothstep(.45,.75,k*.6+w*.55)+smoothstep(.9,.0,deep)*.6; float cap=smoothstep(.70,.86,vnoise(p.xz*.045+t*.12)*.55+k*.55)*smoothstep(14.,30.,deep)*.55*smoothstep(1600.,200.,l); c=mix(c,vec3(1.02,.95,.86),clamp(foam+cap,0.,1.)*.85);
      gl_FragColor=vec4(film(haze(c,p)),1.); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1).rotateX(-Math.PI / 2), m); o.frustumCulled = false; o.position.y = 0; return o;
}

// ---------- forest ----------
const TREE = GLSL + FIREMAP + /* glsl */`varying vec3 vP,vN; varying vec3 vC; varying float vB;`;
function treeMaterial(flat) {
  return new THREE.ShaderMaterial({ uniforms, side: flat ? THREE.DoubleSide : THREE.FrontSide, vertexShader: 'attribute vec3 color; ' + TREE + /* glsl */`void main(){ vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); vec4 f=fireAt(o.xz); float r=fract(sin(dot(o.xz,vec2(12.9,78.2)))*43758.5); vB=smoothstep(.08,.5,f.r+(r-.5)*.15);
      vec3 q=position; float leaf=step(.2,color.g); q.xz*=mix(1.,.30,vB*leaf); q.y*=mix(1.,.86+.2*r,vB); q.x+=sin(uTime*1.3+o.x*.05+r*6.)*q.y*q.y*.0009; vec4 w=instanceMatrix*vec4(q,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal);
      vec3 c=mix(color,color*vec3(1.55,1.25,.75),r*r*.55)*(.72+.5*fract(r*7.)); vC=mix(c,vec3(.022,.018,.016),vB)+vec3(1.6,.32,.03)*f.g*(.18+.5*vB)*(.6+.4*sin(uTime*11.+r*40.)); vC*=1.-.25*f.b; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: TREE + /* glsl */`void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float wrap=clamp((dot(N,uSun)+.35)/1.35,0.,1.); vec3 v=normalize(vP-uEye); float back=pow(max(dot(v,uSun),0.),3.)*.35*(1.-vB); vec3 L=SUNLIGHT*(wrap+back)+SKYLIGHT*(.5+.5*N.y)+BOUNCE*.6; gl_FragColor=vec4(film(haze(vC*L,vP)),1.); }` });
}
function pine(kind, r) {                                                    // 0 umbrella pine, 1 fir-like pine, 2 cypress
  const pos = [], nor = [], col = [], tri = (a, b, c, n1, n2, n3, k) => { pos.push(...a, ...b, ...c); nor.push(...n1, ...n2, ...n3); for (let i = 0; i < 3; i++) col.push(...k); };
  const cone = (y0, y1, r0, sides, k, wob) => { const ring = []; for (let i = 0; i < sides; i++) { const a = (i + r() * 0.5) / sides * 6.283, q = r0 * (1 + (r() - 0.5) * wob); ring.push([Math.cos(a) * q, y0 + (r() - 0.5) * wob * 1.4, Math.sin(a) * q]); } const top = [(r() - 0.5) * wob, y1, (r() - 0.5) * wob]; for (let i = 0; i < sides; i++) { const a = ring[i], b = ring[(i + 1) % sides], n = (p) => { const l = Math.hypot(p[0], p[2]) || 1, s = r0 / (y1 - y0 || 1), m = Math.hypot(1, s); return [p[0] / l / m, s / m, p[2] / l / m]; }; tri(b, a, top, n(b), n(a), [0, 1, 0], k); tri(a, b, [0, y0 + 0.2 * (y1 - y0), 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], k.map((v) => v * 0.45)); } };
  const trunk = (h, w) => { for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, b = (i + 1) / 4 * 6.283, p = [Math.cos(a) * w, -1.5, Math.sin(a) * w], q = [Math.cos(b) * w, -1.5, Math.sin(b) * w], n = [Math.cos(a), 0, Math.sin(a)]; tri(q, p, [0, h, 0], n, n, n, [0.13, 0.085, 0.06]); } };
  if (kind === 0) { trunk(9, 0.55); const k = [0.075, 0.215, 0.05]; cone(6.4, 9.4, 4.6, 8, k, 0.45); cone(8, 11, 3.3, 7, k.map((v) => v * 1.15), 0.4); } else if (kind === 1) { trunk(5, 0.5); const k = [0.05, 0.205, 0.055]; cone(2.4, 8, 3.6, 7, k, 0.4); cone(5, 11, 2.7, 6, k.map((v) => v * 1.1), 0.35); cone(8, 14.2, 1.7, 5, k.map((v) => v * 1.2), 0.3); } else { trunk(3, 0.35); cone(1.2, 13.5, 1.35, 6, [0.04, 0.2, 0.05], 0.15); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function farTree() { const g = new THREE.BufferGeometry(), p = [], n = [], c = [], k = [0.055, 0.205, 0.05]; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, x = Math.cos(a) * 3.6, z = Math.sin(a) * 3.6; p.push(-x, 1.5, -z, x, 1.5, z, 0, 12.5, 0); for (let q = 0; q < 3; q++) { n.push(0.3 * Math.cos(a), 0.85, 0.3 * Math.sin(a)); c.push(...k); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }

export function forest(count = 11000) {
  const r = rng(11), BLOCK = 400, blocks = new Map(), group = new THREE.Group(), shapes = [pine(0, r), pine(1, r), pine(2, r)], far = farTree(), near = treeMaterial(false), thin = treeMaterial(true), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let made = 0; for (let t = 0; t < count * 9 && made < count; t++) { const x = (r() - 0.5) * 4300, z = (r() - 0.5) * 3300 + 60, f = fuel(x, z); if (f < 0.22 || r() > f * 1.25) continue; const y = ground(x, z), kind = y < 40 ? (r() < 0.75 ? 0 : 2) : y > 150 || r() < 0.55 ? 1 : 0, key = `${Math.floor(x / BLOCK)},${Math.floor(z / BLOCK)}`; if (!blocks.has(key)) blocks.set(key, []); blocks.get(key).push({ x, y, z, kind, s: 0.75 + r() * 0.75, a: r() * 6.283 }); made++; }
  const list = []; for (const trees of blocks.values()) { const b = { x: 0, z: 0, near: [], far: null }; for (const t of trees) { b.x += t.x / trees.length; b.z += t.z / trees.length; }
    const put = (geo, mat, some) => { if (!some.length) return null; const o = new THREE.InstancedMesh(geo, mat, some.length); some.forEach((t, i) => { q.setFromAxisAngle(up, t.a); m.compose(new THREE.Vector3(t.x, t.y - 0.2, t.z), q, new THREE.Vector3(t.s, t.s * (0.9 + 0.25 * Math.sin(t.a)), t.s)); o.setMatrixAt(i, m); }); o.computeBoundingSphere(); group.add(o); return o; };
    b.near = [0, 1, 2].map((k) => put(shapes[k], near, trees.filter((t) => t.kind === k))).filter(Boolean); b.far = put(far, thin, trees); list.push(b); }
  return { group, count: made, update(eye, reach = 720) { for (const b of list) { const close = Math.hypot(b.x - eye.x, b.z - eye.z) < reach; for (const o of b.near) o.visible = close; b.far.visible = !close; } } };
}

// ---------- town ----------
export function town(list) {
  const pos = [], nor = [], col = [], id = [], quad = (a, b, c, d, k, i) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); for (const p of [a, b, c, a, c, d]) { pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(...k); id.push(i); } };
  const walls = [[0.80, 0.74, 0.62], [0.86, 0.80, 0.70], [0.78, 0.60, 0.42], [0.84, 0.72, 0.55]], shutters = [[0.10, 0.26, 0.36], [0.14, 0.30, 0.20], [0.42, 0.14, 0.09]];
  list.forEach((h, i) => {
    const s = Math.sin(h.turn), c = Math.cos(h.turn), at = (x, y, z) => [h.x + x * c + z * s, h.y + y, h.z - x * s + z * c], w = h.w / 2, d = h.d / 2, H2 = h.h, k = walls[(h.tint * 4) | 0], o = 0.7, top = H2 + d * 0.55, roof = [0.52 + h.tint * 0.1, 0.20 + h.tint * 0.06, 0.10];
    const wall = (a, b) => quad(at(a[0], -3, a[1]), at(b[0], -3, b[1]), at(b[0], H2, b[1]), at(a[0], H2, a[1]), k, i); wall([-w, d], [w, d]); wall([w, d], [w, -d]); wall([w, -d], [-w, -d]); wall([-w, -d], [-w, d]);
    quad(at(-w - o, H2 - 0.3, d + o), at(w + o, H2 - 0.3, d + o), at(w + o, top, 0), at(-w - o, top, 0), roof, i); quad(at(w + o, H2 - 0.3, -d - o), at(-w - o, H2 - 0.3, -d - o), at(-w - o, top, 0), at(w + o, top, 0), roof, i);
    for (const e of [-1, 1]) quad(at(e * w, H2, e * d), at(e * w, H2, -e * d), at(e * w, top - 0.2, 0), at(e * w, top - 0.2, 0), k, i);
    const sh = shutters[(h.tint * 9.7 | 0) % 3], n = Math.max(2, Math.round(h.w / 3.4)); for (const f of [1, -1]) for (let fl = 0; fl < (H2 > 6 ? 2 : 1); fl++) for (let j = 0; j < n; j++) { const x = (j + 0.5) / n * h.w - w, y = 1.3 + fl * 3.1, z = f * (d + 0.04), p = (a, b, e) => at(f * (x + a), y + b, z + f * e); quad(p(-0.5, 0, 0), p(0.5, 0, 0), p(0.5, 1.5, 0), p(-0.5, 1.5, 0), [0.045, 0.05, 0.06], i); for (const e of [-1, 1]) quad(p(e * 0.78 - 0.26, -0.05, 0.05), p(e * 0.78 + 0.26, -0.05, 0.05), p(e * 0.78 + 0.26, 1.55, 0.05), p(e * 0.78 - 0.26, 1.55, 0.05), sh, i); }
    if (h.tint > 0.4) { const x = w * 0.5, b = [0.6, 0.5, 0.4]; for (const [a, e, q, r2] of [[-0.5, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, -0.5], [0.5, -0.5, -0.5, -0.5], [-0.5, -0.5, -0.5, 0.5]]) quad(at(x + a, top - 1.6, e), at(x + q, top - 1.6, r2), at(x + q, top + 0.9, r2), at(x + a, top + 0.9, e), b, i); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('id', new THREE.Float32BufferAttribute(id, 1));
  const life = new Uint8Array(128).fill(255), t = new THREE.DataTexture(life, 128, 1, THREE.RedFormat); t.needsUpdate = true;
  const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uLife: { value: t } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; attribute float id; uniform sampler2D uLife; varying vec3 p,n,c; varying float f; void main(){ f=texture2D(uLife,vec2((id+.5)/128.,.5)).r; p=position; n=normal; c=color; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: GLSL + /* glsl */`varying vec3 p,n,c; varying float f; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float a=vnoise(vec2(p.x+p.z,p.y)*1.1), tile=step(.3,c.r-c.g)*step(.3,N.y); vec3 k=c*(.82+.3*a); k*=1.-tile*.32*smoothstep(.35,.9,abs(sin((p.x*N.z-p.z*N.x)*5.)))*smoothstep(500.,80.,length(p-uEye)); float gone=1.-f; float hole=smoothstep(gone-.1,gone+.1,vnoise(p.xz*.6+p.y*.4)*.8+.12); if(gone>.98&&vnoise(p.xz*.5+p.y*.8)>.45) discard; k=mix(vec3(.025),k,mix(1.,hole,step(.05,gone))); vec3 L=SUNLIGHT*max(dot(N,uSun),0.)+SKYLIGHT*(.55+.45*N.y)+BOUNCE*1.2; vec3 o=k*L+vec3(2.4,.6,.08)*(1.-hole)*step(.05,gone)*step(gone,.97)*(.6+.4*sin(uTime*10.+p.x)); gl_FragColor=vec4(film(haze(o,p)),1.); }` });
  return { mesh: new THREE.Mesh(g, m), update() { list.forEach((h, i) => { life[i] = clamp(h.life, 0, 1) * 255; }); t.needsUpdate = true; } };
}
void noise; void fbm;
