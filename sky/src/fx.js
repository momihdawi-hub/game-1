// Smoke, flames, water, spray, steam and embers: one sorted cloud of soft pictures, no memory made while flying.
import * as THREE from 'three';
import { GLSL, uniforms, SUN } from './light.js';
import { ground } from './land.js';
const MAX = 2600, F = 17;               // numbers per particle: x y z vx vy vz age life size grow turn spin kind r g b a
const KIND = { smoke: 0, flame: 1, water: 2, mist: 3, ember: 4 };
/** 4 x 4 clean shapes: puff, flame, water, mist. Red holds the light, alpha the shape. */
function atlas() {
  const n = 256, N = n * 4, d = new Uint8Array(N * N * 4), clamp = (v) => Math.max(0, Math.min(1, v)); let q = 7; const r = () => (q = q * 48271 % 2147483647) / 2147483647;
  const put = (c, i, j, l, a) => { const o = ((((c >> 2) * n + j) * N) + (c & 3) * n + i) * 4; d[o] = clamp(l) * 255; d[o + 3] = clamp(a) * 255; };
  for (let c = 0; c < 16; c++) { const row = c >> 2, B = [];
    if (row === 0 || row === 3) { B.push([0, 0, 0.60]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * 0.5, k = 0.36 + r() * 0.12; B.push([Math.cos(a) * 0.47, Math.sin(a) * 0.47, k]); } }
    if (row === 2) { B.push([0, 0, 0.46]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r() * 0.7, k = 0.16 + r() * 0.17, m = 0.42 + r() * 0.22; B.push([Math.cos(a) * m, Math.sin(a) * m, k]); } for (let i = 0; i < 4; i++) { const a = r() * 6.283; B.push([Math.cos(a) * 0.80, Math.sin(a) * 0.80, 0.06 + r() * 0.06]); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1;
      if (row === 1) { const t = (y + 1) / 2, s = c * 1.7, bend = Math.sin(t * 5 + s) * 0.13 * t, w = 0.70 * Math.sin(Math.PI * Math.min(1, (t * 0.90 + 0.10)) ** 0.62) ** 0.9 * (1 - t * 0.25), k = Math.abs(x - bend), side = Math.max(0, 0.30 - Math.hypot((x - 0.42 * (c & 1 ? 1 : -1)) * 1.35, (y + 0.28) * 0.62)) ; const e = Math.max(w - k, side); put(c, i, j, clamp(e * 1.7) * (1.15 - t * 0.55), clamp(e * 60)); continue; }
      let e = -1, z = -1, l = 0; for (const [u, v, k] of B) { const m = Math.hypot(x - u, y - v), f = k - m; if (f > e) e = f; if (m < k) { const h = Math.sqrt(k * k - m * m); if (h + k * 0.35 > z) { z = h + k * 0.35; l = ((x - u) * -0.42 + (y - v) * 0.72 + h * 0.55) / k; } } }
      put(c, i, j, l * 0.5 + 0.5, row === 3 ? e * 6 : e * 60); } }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function createFx() {
  const p = new Float32Array(MAX * F); let count = 0, next = 0; const order = new Uint16Array(MAX), depth = new Float32Array(MAX);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); for (const [k, a] of [['iA', A], ['iB', B], ['iC', C]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uAtlas: { value: atlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec4 iA,iB,iC; varying vec2 uvv,q; varying vec4 c; varying vec3 w; varying float k; void main(){ float a=iB.x,cs=cos(a),sn=sin(a); vec2 o=mat2(cs,sn,-sn,cs)*vec2(position.x*iB.w,position.y); q=position.xy; vec4 v=viewMatrix*vec4(iA.xyz,1.); k=iB.z; v.xy+=o*iA.w; float cell=iB.y; uvv=(vec2(mod(cell,4.),floor(cell/4.))+(position.xy*.5+.5)*.98+.01)/4.; c=iC; w=iA.xyz; gl_Position=projectionMatrix*v; }`,
    fragmentShader: GLSL + /* glsl */`uniform sampler2D uAtlas; varying vec2 uvv,q; varying vec4 c; varying vec3 w; varying float k; void main(){ vec4 t=texture2D(uAtlas,uvv); float a=t.a*c.a; if(a<.01) discard; vec3 o; float l=t.r;
      if(k<.5){ o=c.rgb*(.62+.40*smoothstep(.44,.50,l)+.45*smoothstep(.70,.76,l)); o=haze(o,w); }
      else if(k<1.5){ o=mix(S(.96,.26,.10),S(1.,.55,.10),smoothstep(.20,.24,l)); o=mix(o,S(1.,.83,.22),smoothstep(.42,.46,l)); o=mix(o,S(1.,.97,.74),smoothstep(.66,.70,l)); }
      else if(k<2.5){ o=mix(S(.35,.76,.94),S(.72,.93,1.),smoothstep(.36,.42,l)); o=mix(o,S(1.,1.,1.),smoothstep(.60,.66,l)); o=haze(o,w); }
      else if(k<3.5){ o=c.rgb*mix(S(.84,.92,.98),S(1.,1.,1.),smoothstep(.40,.60,l)); o=haze(o,w); }
      else o=S(1.,.72,.20);
      gl_FragColor=vec4(film(o)*a,a); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  function put(kind, x, y, z, vx, vy, vz, life, size, grow, r, gg, b, a) { const i = next; next = (next + 1) % MAX; count = Math.max(count, i + 1); const o = i * F; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz; p[o + 6] = 0; p[o + 7] = life; p[o + 8] = size; p[o + 9] = grow; p[o + 10] = Math.random() * 6.28; p[o + 11] = (Math.random() - 0.5) * (kind === 0 ? 0.35 : 1.4); p[o + 12] = kind; p[o + 13] = r; p[o + 14] = gg; p[o + 15] = b; p[o + 16] = a; }
  const R = (k = 1) => (Math.random() - 0.5) * 2 * k; let smokeDue = 0, flameDue = 0;
  return {
    mesh,
    /** Fire on the map: flames near the eye, columns of smoke from everywhere. */
    fire(fire, eye, dt) {
      const list = [...fire.burning]; if (!list.length) return; const w = fire.wind; smokeDue += dt * Math.min(20, 5 + list.length * 0.3); while (smokeDue > 1) { smokeDue--; const k = list[(Math.random() * list.length) | 0], h = fire.heat[k]; if (Math.random() > h + 0.15) continue; const q = fire.mid(k), y = fire.high[k]; const d = 0.045 + Math.random() * 0.05; put(0, q.x + R(9), y + 8 + Math.random() * 8, q.z + R(9), w.x * 0.7 + R(1.2), 10 + Math.random() * 5 + h * 4, w.z * 0.7 + R(1.2), 15 + Math.random() * 9, 7 + Math.random() * 6, 1.5 + Math.random() * 1.1, d * 1.25, d * 0.95, d * 1.12, 1); }
      flameDue += dt * Math.min(170, list.length * 6); while (flameDue > 1) { flameDue--; const k = list[(Math.random() * list.length) | 0], h = fire.heat[k], q = fire.mid(k), d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d > 1600 && Math.random() < 0.5) continue; const s = 5 + 11 * h * (0.55 + 0.7 * Math.random()), x = q.x + R(10), z = q.z + R(10); put(1, x, ground(x, z) + s * 0.86, z, 0, 3, 0, 0.5 + Math.random() * 0.5, s, 0, 0.8 + 0.4 * h, 0, 0, 0.95); if (d < 900 && Math.random() < 0.12) put(4, x, fire.high[k] + 10, z, w.x + R(5), 9 + Math.random() * 11, w.z + R(5), 2 + Math.random() * 2, 0.32, 0, 1, 0, 0, 1); }
    },
    /** The load leaving the plane: a solid mass that tears into sheets, fingers and mist. */
    drop(at, v, dt) { const n = Math.round(dt * 110 + Math.random()); for (let i = 0; i < n; i++) { const k = Math.random() * dt, s = Math.random(); put(2, at.x + v.x * k + R(1), at.y - 1.2 + R(0.5), at.z + v.z * k + R(1), v.x * (0.96 - s * 0.2) + R(2.6), v.y - 4 - s * 3, v.z * (0.96 - s * 0.2) + R(2.6), 2.2 + s * 2.2, 1.0 + s * 1.4, 2.0 + s * 2.6, 1, 1, 1, 1); } if (Math.random() < dt * 40) put(3, at.x, at.y - 2, at.z, v.x * 0.55 + R(2), v.y * 0.5 - 2, v.z * 0.55 + R(2), 4.5, 4, 5.5, 0.9, 0.95, 1, 0.42); },
    land(hit) { if (hit.steam > 0.02 || hit.killed) { for (let i = 0; i < 2 + hit.steam * 5; i++) put(3, hit.x + R(hit.wide * 0.6), hit.y + 4, hit.z + R(hit.wide * 0.6), R(6), 6 + Math.random() * 7, R(6), 5 + Math.random() * 4, 8, 7, 1.0, 0.97, 0.94, 0.72); } else if (Math.random() < 0.5) put(3, hit.x + R(6), hit.y + 2, hit.z + R(6), R(4), 3 + Math.random() * 3, R(4), 2, 5, 6, 0.8, 0.85, 0.85, 0.4); },
    /** Skimming the sea: two curtains and a trail of foam. */
    skim(s, ax, dt, strong) { const n = Math.round(dt * 60 * strong + Math.random()); for (let i = 0; i < n; i++) { const k = i % 2 ? 1 : -1, b = Math.random() * 9 - 2, f = 0.5 + Math.random() * 0.5; put(2, s.x - ax.f.x * b + ax.r.x * k * 1.5, 0.3, s.z - ax.f.z * b + ax.r.z * k * 1.5, ax.f.x * s.speed * 0.42 + ax.r.x * k * 9 * f, 5 + 9 * f * strong, ax.f.z * s.speed * 0.42 + ax.r.z * k * 9 * f, 0.7 + Math.random() * 0.5, 0.45, 1.5, 1, 1, 1, 1); } if (Math.random() < dt * 14) put(3, s.x - ax.f.x * 8, 1.4, s.z - ax.f.z * 8, ax.f.x * s.speed * 0.25, 2.2, ax.f.z * s.speed * 0.25, 2.2, 3, 5, 1, 1, 1, 0.45); },
    burst(x, y, z, n = 14, dark = false) { for (let i = 0; i < n; i++) dark ? (put(0, x + R(3), y + 2, z + R(3), R(12), 4 + Math.random() * 13, R(12), 3 + Math.random() * 4, 4, 7, 0.08, 0.06, 0.07, 1), put(1, x + R(4), y + 3, z + R(4), R(9), 5 + Math.random() * 9, R(9), 0.5 + Math.random() * 0.7, 6, 9, 1.2, 0, 0, 1)) : put(3, x + R(4), y + 1, z + R(4), R(9), 5 + Math.random() * 9, R(9), 1.8, 4, 7, 0.75, 0.66, 0.52, 0.5); },
    trail(s, ax, much) { if (much > 0) put(0, s.x - ax.f.x * 2 + ax.r.x * 4.5, s.y + 2, s.z - ax.f.z * 2 + ax.r.z * 4.5, ax.f.x * s.speed * 0.3, 1, ax.f.z * s.speed * 0.3, 1.8, 1.2, 3.4, 0.05, 0.045, 0.04, 0.55 * much); },
    update(dt, eye, look, wind) {
      let n = 0; for (let i = 0; i < count; i++) { const o = i * F; if (p[o + 7] <= 0) continue; p[o + 6] += dt; if (p[o + 6] >= p[o + 7]) { p[o + 7] = 0; continue; } const k = p[o + 12];
        if (k === 0) { const a = 1 - Math.exp(-dt * 0.075); p[o + 3] += (wind.x * 3.4 - p[o + 3]) * a; p[o + 4] += (5 - p[o + 4]) * a; p[o + 5] += (wind.z * 3.4 - p[o + 5]) * a; } else if (k === 2) { const a = Math.exp(-dt * 0.75); p[o + 3] = wind.x + (p[o + 3] - wind.x) * a; p[o + 5] = wind.z + (p[o + 5] - wind.z) * a; p[o + 4] = Math.max(-34, p[o + 4] - 9.81 * dt); } else if (k === 3) { const a = Math.exp(-dt * 1.1); p[o + 3] = wind.x * 0.8 + (p[o + 3] - wind.x * 0.8) * a; p[o + 5] = wind.z * 0.8 + (p[o + 5] - wind.z * 0.8) * a; p[o + 4] *= Math.exp(-dt * 0.5); } else if (k === 4) { p[o + 3] += R(14) * dt; p[o + 5] += R(14) * dt; }
        p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt; p[o + 8] += p[o + 9] * dt; p[o + 10] += p[o + 11] * dt; const d = (p[o] - eye.x) * look.x + (p[o + 1] - eye.y) * look.y + (p[o + 2] - eye.z) * look.z; if (d < 1 && k !== 0) continue; if (d < -60) continue; depth[i] = d; order[n++] = i; }
      const s = order.subarray(0, n).sort((a, b) => depth[b] - depth[a]); for (let j = 0; j < n; j++) { const i = s[j], o = i * F, t = p[o + 6] / p[o + 7], k = p[o + 12]; let a = p[o + 16]; const grow = k === 0 ? Math.min(1, t * 8 + 0.25) * Math.min(1, (1 - t) * 2.6) ** 0.7 : k === 1 ? Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.5 : k === 2 ? Math.min(1, (1 - t) * 2.2) ** 0.7 : 1; a *= k === 0 ? Math.min(1, Math.max(0, (depth[i] - 5) / 45)) : k === 3 ? Math.min(1, t * 7) * (1 - t) ** 1.2 : 1;
        A.array.set([p[o], p[o + 1], p[o + 2], p[o + 8] * grow], j * 4); const cell = k === 0 ? i & 3 : k === 1 ? 4 + (i & 3) : k === 2 ? 8 + (i & 3) : k === 3 ? 12 + (i & 3) : 8; B.array.set([k === 1 ? Math.sin(i + p[o + 6] * 5) * 0.12 : k === 0 || k === 3 ? Math.sin(p[o + 10]) * 0.35 : p[o + 10], cell, k, k === 1 ? 0.8 : 1], j * 4); C.array.set([p[o + 13], p[o + 14], p[o + 15], a], j * 4); }
      g.instanceCount = n; for (const a of [A, B, C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } return n;
    },
    clear() { p.fill(0); count = next = 0; },
  };
}
void KIND; void SUN;
