// Smoke, flames, water, spray, steam and embers: one sorted cloud of soft pictures, no memory made while flying.
import * as THREE from 'three';
import { GLSL, uniforms, SUN } from './light.js';
import { ground } from './land.js';
const MAX = 2600, F = 17;               // numbers per particle: x y z vx vy vz age life size grow turn spin kind r g b a
const KIND = { smoke: 0, flame: 1, water: 2, mist: 3, ember: 4 };
function atlas() {                       // 4 x 4: smoke x4, flame x4, water sheets x4, mist, drop
  const n = 128, N = 512, d = new Uint8Array(N * N * 4), h = (x, y, s) => { const q = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  const v = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return (h(i, j, s) * (1 - u) + h(i + 1, j, s) * u) * (1 - w) + (h(i, j + 1, s) * (1 - u) + h(i + 1, j + 1, s) * u) * w; }, f = (x, y, s) => { let q = 0, a = 0.5; for (let i = 0; i < 5; i++) { q += a * v(x, y, s + i); x *= 2.05; y *= 2.05; a *= 0.5; } return q; };
  for (let c = 0; c < 16; c++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1, r = Math.hypot(x, y), row = c >> 2, s = c * 13.7; let a = 0, l = 0.5;
    if (row === 0) { const q = f(x * 2.2 + 5, y * 2.2 + 5, s), w = f(x * 2.2 + 5.25, y * 2.2 + 5.25, s); a = Math.max(0, Math.min(1, (1.05 - r - (0.62 - q) * 1.5) * 1.7)); l = Math.max(0, Math.min(1, 0.55 + (q - w) * 3.2 + (x + y) * 0.16 * (1 - r))); }
    if (row === 1) { const t = (y + 1) / 2, q = f(x * 2.6 + 9, y * 1.7 + 4, s), w = 0.78 * (1 - t) ** 0.7 * Math.min(1, t * 6 + 0.25); a = Math.max(0, Math.min(1, (w - Math.abs(x + (q - 0.5) * 0.9 * t) - (0.55 - q) * 0.55) * 4)); l = Math.max(0, Math.min(1, a * 1.1 - t * 0.35)); }
    if (row === 2) { const q = f(x * 3.4 + 2, y * 3.4 + 7, s), k = f(x * 9, y * 9, s + 3); a = Math.max(0, Math.min(1, (0.98 - r - (0.56 - q) * 2.1) * 2.6)) * (0.55 + 0.45 * k * 1.6); l = Math.min(1, 0.35 + k * 1.1); }
    if (row === 3) { if (c < 14) { const q = f(x * 1.6 + 3, y * 1.6 + 8, s); a = Math.max(0, 1 - r) ** 1.5 * (0.5 + q); l = 0.6 + q * 0.3; } else { a = Math.max(0, 1 - r) ** 2; l = 1; } }
    const o = ((((c >> 2) * n + j) * N) + (c & 3) * n + i) * 4; d[o] = l * 255; d[o + 1] = d[o + 2] = 0; d[o + 3] = Math.min(1, a) * 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function createFx() {
  const p = new Float32Array(MAX * F); let count = 0, next = 0; const order = new Uint16Array(MAX), depth = new Float32Array(MAX);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); for (const [k, a] of [['iA', A], ['iB', B], ['iC', C]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uAtlas: { value: atlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec4 iA,iB,iC; varying vec2 uvv,q; varying vec4 c; varying vec3 w; varying float k; void main(){ float a=iB.x,cs=cos(a),sn=sin(a); vec2 o=mat2(cs,sn,-sn,cs)*vec2(position.x*iB.w,position.y); q=position.xy; vec4 v=viewMatrix*vec4(iA.xyz,1.); k=iB.z; v.xy+=o*iA.w; float cell=iB.y; uvv=(vec2(mod(cell,4.),floor(cell/4.))+(position.xy*.5+.5)*.98+.01)/4.; c=iC; w=iA.xyz; gl_Position=projectionMatrix*v; }`,
    fragmentShader: GLSL + /* glsl */`uniform sampler2D uAtlas; varying vec2 uvv,q; varying vec4 c; varying vec3 w; varying float k; void main(){ vec4 t=texture2D(uAtlas,uvv); float a=t.a*c.a; if(a<.004) discard; vec3 o; float add=0.; vec3 v=normalize(w-uEye); float toSun=pow(max(dot(v,uSun),0.),4.);
      if(k<.5){ vec3 L=SKYLIGHT*.75+SUNLIGHT*(t.r*1.05+.05)+vec3(1.4,.75,.3)*toSun*(1.-t.a*.8); o=c.rgb*L; o=haze(o,w); }
      else if(k<1.5){ o=mix(vec3(1.9,.26,.03),vec3(3.4,2.0,.55),smoothstep(.25,.95,t.r*c.r)); add=.75; o=mix(o,skyBase(vec3(v.x,.02,v.z)),clamp(length(w-uEye)*.00009,0.,.5)); }
      else if(k<3.5){ o=c.rgb*(SKYLIGHT*.95+SUNLIGHT*(.30+.62*t.r)+vec3(1.6,1.15,.75)*toSun*.9); o=haze(o,w); }
      else { o=vec3(3.6,1.35,.25)*c.r; add=1.; }
      gl_FragColor=vec4(film(o)*a,a*(1.-add)); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  function put(kind, x, y, z, vx, vy, vz, life, size, grow, r, gg, b, a) { const i = next; next = (next + 1) % MAX; count = Math.max(count, i + 1); const o = i * F; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz; p[o + 6] = 0; p[o + 7] = life; p[o + 8] = size; p[o + 9] = grow; p[o + 10] = Math.random() * 6.28; p[o + 11] = (Math.random() - 0.5) * (kind === 0 ? 0.35 : 1.4); p[o + 12] = kind; p[o + 13] = r; p[o + 14] = gg; p[o + 15] = b; p[o + 16] = a; }
  const R = (k = 1) => (Math.random() - 0.5) * 2 * k; let smokeDue = 0, flameDue = 0;
  return {
    mesh,
    /** Fire on the map: flames near the eye, columns of smoke from everywhere. */
    fire(fire, eye, dt) {
      const list = [...fire.burning]; if (!list.length) return; const w = fire.wind; smokeDue += dt * Math.min(46, 6 + list.length * 0.55); while (smokeDue > 1) { smokeDue--; const k = list[(Math.random() * list.length) | 0], h = fire.heat[k]; if (Math.random() > h + 0.15) continue; const q = fire.mid(k), y = fire.high[k]; const d = 0.05 + Math.random() * 0.10 + (1 - h) * 0.2; put(0, q.x + R(9), y + 10 + Math.random() * 10, q.z + R(9), w.x * 0.8 + R(1.5), 9 + Math.random() * 6 + h * 4, w.z * 0.8 + R(1.5), 11 + Math.random() * 8, 11 + Math.random() * 8, 5.4, d * 1.12, d, d * 0.9, 0.80); }
      flameDue += dt * Math.min(210, list.length * 7); while (flameDue > 1) { flameDue--; const k = list[(Math.random() * list.length) | 0], h = fire.heat[k], q = fire.mid(k), d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d > 1600 && Math.random() < 0.5) continue; const s = 3.5 + 7.5 * h * (0.6 + 0.8 * Math.random()), x = q.x + R(10), z = q.z + R(10); put(1, x, ground(x, z) + s * 0.72, z, w.x * 0.25, 1.5 + 3 * h, w.z * 0.25, 0.45 + Math.random() * 0.45, s, 1.2, 0.8 + 0.4 * h, 0, 0, 0.95); if (d < 900 && Math.random() < 0.12) put(4, x, fire.high[k] + 8, z, w.x + R(5), 9 + Math.random() * 11, w.z + R(5), 2 + Math.random() * 2, 0.32, 0, 1, 0, 0, 1); }
    },
    /** The load leaving the plane: a solid mass that tears into sheets, fingers and mist. */
    drop(at, v, dt) { const n = Math.round(dt * 170 + Math.random()); for (let i = 0; i < n; i++) { const k = Math.random() * dt, s = Math.random(); put(2, at.x + v.x * k + R(1), at.y - 1.2 + R(0.5), at.z + v.z * k + R(1), v.x * (0.96 - s * 0.2) + R(2.6), v.y - 4 - s * 3, v.z * (0.96 - s * 0.2) + R(2.6), 2.4 + s * 2.4, 1.6 + s * 1.5, 5.2 + s * 3, 0.86, 0.95, 1, 0.92); } if (Math.random() < dt * 40) put(3, at.x, at.y - 2, at.z, v.x * 0.55 + R(2), v.y * 0.5 - 2, v.z * 0.55 + R(2), 4.5, 4, 5.5, 0.9, 0.95, 1, 0.42); },
    land(hit) { if (hit.steam > 0.02 || hit.killed) { for (let i = 0; i < 2 + hit.steam * 5; i++) put(3, hit.x + R(hit.wide * 0.6), hit.y + 4, hit.z + R(hit.wide * 0.6), R(6), 6 + Math.random() * 7, R(6), 5 + Math.random() * 4, 8, 7, 1.0, 0.97, 0.94, 0.72); } else if (Math.random() < 0.5) put(3, hit.x + R(6), hit.y + 2, hit.z + R(6), R(4), 3 + Math.random() * 3, R(4), 2, 5, 6, 0.8, 0.85, 0.85, 0.4); },
    /** Skimming the sea: two curtains and a trail of foam. */
    skim(s, ax, dt, strong) { const n = Math.round(dt * 150 * strong + Math.random()); for (let i = 0; i < n; i++) { const k = i % 2 ? 1 : -1, b = Math.random() * 9 - 2, f = 0.5 + Math.random() * 0.5; put(2, s.x - ax.f.x * b + ax.r.x * k * 1.5, 0.3, s.z - ax.f.z * b + ax.r.z * k * 1.5, ax.f.x * s.speed * 0.42 + ax.r.x * k * 9 * f, 5 + 9 * f * strong, ax.f.z * s.speed * 0.42 + ax.r.z * k * 9 * f, 0.9 + Math.random() * 0.6, 0.9, 4.2, 0.95, 1, 1, 0.75); } if (Math.random() < dt * 26) put(3, s.x - ax.f.x * 8, 1.4, s.z - ax.f.z * 8, ax.f.x * s.speed * 0.25, 2.2, ax.f.z * s.speed * 0.25, 2.2, 3, 5, 1, 1, 1, 0.45); },
    burst(x, y, z, n = 14, dark = false) { for (let i = 0; i < n; i++) dark ? (put(0, x + R(3), y + 2, z + R(3), R(12), 4 + Math.random() * 13, R(12), 3 + Math.random() * 4, 4, 7, 0.09, 0.08, 0.075, 0.9), put(1, x + R(4), y + 3, z + R(4), R(9), 5 + Math.random() * 9, R(9), 0.5 + Math.random() * 0.7, 6, 9, 1.2, 0, 0, 1)) : put(3, x + R(4), y + 1, z + R(4), R(9), 5 + Math.random() * 9, R(9), 1.8, 4, 7, 0.75, 0.66, 0.52, 0.5); },
    trail(s, ax, much) { if (much > 0) put(0, s.x - ax.f.x * 2 + ax.r.x * 4.5, s.y + 2, s.z - ax.f.z * 2 + ax.r.z * 4.5, ax.f.x * s.speed * 0.3, 1, ax.f.z * s.speed * 0.3, 1.8, 1.2, 3.4, 0.05, 0.045, 0.04, 0.55 * much); },
    update(dt, eye, look, wind) {
      let n = 0; for (let i = 0; i < count; i++) { const o = i * F; if (p[o + 7] <= 0) continue; p[o + 6] += dt; if (p[o + 6] >= p[o + 7]) { p[o + 7] = 0; continue; } const k = p[o + 12];
        if (k === 0) { const a = 1 - Math.exp(-dt * 0.22); p[o + 3] += (wind.x * 1.5 - p[o + 3]) * a; p[o + 4] += (3.2 - p[o + 4]) * a; p[o + 5] += (wind.z * 1.5 - p[o + 5]) * a; } else if (k === 2) { const a = Math.exp(-dt * 0.75); p[o + 3] = wind.x + (p[o + 3] - wind.x) * a; p[o + 5] = wind.z + (p[o + 5] - wind.z) * a; p[o + 4] = Math.max(-34, p[o + 4] - 9.81 * dt); } else if (k === 3) { const a = Math.exp(-dt * 1.1); p[o + 3] = wind.x * 0.8 + (p[o + 3] - wind.x * 0.8) * a; p[o + 5] = wind.z * 0.8 + (p[o + 5] - wind.z * 0.8) * a; p[o + 4] *= Math.exp(-dt * 0.5); } else if (k === 4) { p[o + 3] += R(14) * dt; p[o + 5] += R(14) * dt; }
        p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt; p[o + 8] += p[o + 9] * dt; p[o + 10] += p[o + 11] * dt; const d = (p[o] - eye.x) * look.x + (p[o + 1] - eye.y) * look.y + (p[o + 2] - eye.z) * look.z; if (d < 1 && k !== 0) continue; if (d < -60) continue; depth[i] = d; order[n++] = i; }
      const s = order.subarray(0, n).sort((a, b) => depth[b] - depth[a]); for (let j = 0; j < n; j++) { const i = s[j], o = i * F, t = p[o + 6] / p[o + 7], k = p[o + 12]; let a = p[o + 16]; a *= k === 0 ? Math.min(1, t * 9) * (1 - t) ** 1.2 * Math.min(1, Math.max(0, (depth[i] - 3) / 40)) : k === 1 ? Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.06)) : k === 2 ? (1 - t) ** 0.8 * Math.min(1, t * 22 + 0.35) : k === 3 ? Math.min(1, t * 7) * (1 - t) ** 1.5 : 1 - t;
        A.array.set([p[o], p[o + 1], p[o + 2], p[o + 8]], j * 4); const cell = k === 0 ? i & 3 : k === 1 ? 4 + (i & 3) : k === 2 ? 8 + (i & 3) : k === 3 ? 12 + (i & 1) : 15; B.array.set([k === 1 ? Math.sin(i + p[o + 6] * 5) * 0.16 : p[o + 10], cell, k, k === 1 ? 0.72 : 1], j * 4); C.array.set([p[o + 13], p[o + 14], p[o + 15], a], j * 4); }
      g.instanceCount = n; for (const a of [A, B, C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } return n;
    },
    clear() { p.fill(0); count = next = 0; },
  };
}
void KIND; void SUN;
