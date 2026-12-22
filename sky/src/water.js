// Filling the tank, drawn: buoys that mark the lane, two curtains of water beside the hull, the white trail, and the ring that shows where a drop will land.
import * as THREE from 'three';
import { GLSL, uniforms } from './light.js';
import { ground } from './land.js';
import { PLANE } from './flight.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function buoys(lanes) {
  const pts = []; for (const l of lanes) for (let d = -l.L / 2; d <= l.L / 2 + 1; d += 80) for (const e of [-26, 26]) pts.push({ x: l.x + l.dx * d - l.dz * e, z: l.z + l.dz * d + l.dx * e, end: Math.abs(Math.abs(d) - l.L / 2) < 1 });
  const prof = [[0, -1.2], [2.1, -0.6], [2.4, 0.5], [1.7, 1.5], [0.7, 2.2], [0.45, 4.6], [0.9, 4.8], [0.9, 6], [0, 6.4]].map(([a, b]) => new THREE.Vector2(a, b)), g = new THREE.LatheGeometry(prof, 12), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i); col.push(...(y > 4.7 ? [1, 0.93, 0.5] : y > 1 && y < 2.3 ? [1, 1, 1] : [1, 0.16, 0.04])); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; uniform float uTime; varying vec3 c,n,p; void main(){ vec4 w=instanceMatrix*vec4(position,1.); w.y+=sin(uTime*1.6+w.x*.1)*.35; p=w.xyz; n=normalize(mat3(instanceMatrix)*normal); c=color; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: GLSL + 'varying vec3 c,n,p; void main(){ gl_FragColor=vec4(film(haze(lit(c,tone(dot(normalize(n),uSun)+.15),n.y),p)),1.); }' });
  const o = new THREE.InstancedMesh(g, m, pts.length), M = new THREE.Matrix4(); pts.forEach((q, i) => { const s = q.end ? 2 : 1.15; o.setMatrixAt(i, M.makeScale(s, s, s).setPosition(q.x, 0, q.z)); }); o.frustumCulled = false; return o;
}
export function createWater() {
  const group = new THREE.Group();
  // Curtains: rows along the hull, each a stream that rises outwards and falls.
  const A = 22, B = 9, pos = new Float32Array(A * B * 2 * 3), uv = [], ix = []; for (const e of [0, 1]) for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { uv.push(i / (A - 1), j / (B - 1)); if (i && j) { const k = (e * A + i) * B + j; ix.push(k, k - 1, k - B, k - 1, k - B - 1, k - B); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const amount = { value: 0 };
  const sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...uniforms, uAmount: amount }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u=uv; p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: GLSL + /* glsl */`uniform float uAmount; varying vec2 u; varying vec3 p; void main(){ float n=vnoise(vec2(u.x*9.-uTime*9.,u.y*4.-uTime*3.)), m=vnoise(vec2(u.x*22.-uTime*16.,u.y*7.)); float e=n*.6+m*.4; float edge=u.y*.95+u.x*u.x*.75+smoothstep(.12,0.,u.x)*.4; if(e<edge*.66) discard; vec3 c=mix(S(.42,.82,.96),S(.80,.96,1.),step(.42,e)); c=mix(c,S(1.,1.,1.),max(step(e,edge*.66+.09),step(.60,e))); gl_FragColor=vec4(film(c),.95*uAmount); }` })); sheet.frustumCulled = false; sheet.renderOrder = 4; group.add(sheet);
  // Trail on the sea.
  const T = 70, tp = new Float32Array(T * 2 * 3), ta = new Float32Array(T * 2), tu = [], ti = []; for (let i = 0; i < T; i++) { tu.push(0, 1); if (i) { const k = i * 2; ti.push(k, k + 1, k - 2, k + 1, k - 1, k - 2); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('age', new THREE.BufferAttribute(ta, 1).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('side', new THREE.Float32BufferAttribute(tu, 1)); tg.setIndex(ti); const trail = [];
  const wake = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute float age,side; varying float a,s; varying vec3 p; void main(){ a=age; s=side; p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: GLSL + 'varying float a,s; varying vec3 p; void main(){ float x=abs(s*2.-1.), n=vnoise(p.xz*.35), rim=smoothstep(.62,.70,x+(n-.5)*.4), mid=step(x,.34*(1.-a))*step(.35+a,n+.35); float k=max(rim,mid)*step(a*1.1,n*.6+.55-a*.25); if(k<.5||a>=1.) discard; gl_FragColor=vec4(film(S(1.,1.,1.)),.92); }' })); wake.frustumCulled = false; wake.renderOrder = 1; group.add(wake);
  // Where the water would land.
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.80, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false })), dot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20).rotateX(-Math.PI / 2), ring.material); ring.add(dot); ring.renderOrder = 6; dot.renderOrder = 6; ring.visible = false; group.add(ring);
  let on = 0, due = 0;
  return { group,
    update(s, ax, dt) {
      const want = s.wet || (s.scooping && s.y < PLANE.hull + 1.6) ? 1 : 0; on += (want - on) * Math.min(1, dt * (want ? 9 : 5)); amount.value = clamp(on * 1.3, 0, 1); sheet.visible = on > 0.02;
      if (sheet.visible) { const f = Math.hypot(ax.f.x, ax.f.z) || 1, fx = ax.f.x / f, fz = ax.f.z / f; let k = 0; for (const e of [-1, 1]) for (let i = 0; i < A; i++) { const t = i / (A - 1), back = -6.5 + t * 25, h = on * (1.6 + 4.6 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 0.8), out = 1.2 + t * 6.5; for (let j = 0; j < B; j++) { const v = j / (B - 1), w = out + v * (1.5 + h * 0.75), y = 0.1 + h * Math.sin(v * 2.3) * 0.95; pos[k++] = s.x - fx * back - fz * e * w; pos[k++] = y; pos[k++] = s.z - fz * back + fx * e * w; } } g.attributes.position.needsUpdate = true; }
      due -= dt; if (want && due < 0) { due = 0.06; trail.unshift({ x: s.x - ax.f.x * 5, z: s.z - ax.f.z * 5, rx: ax.r.x, rz: ax.r.z, t: 0 }); if (trail.length > T) trail.pop(); } for (const q of trail) q.t += dt; while (trail.length && trail[trail.length - 1].t > 4.2) trail.pop();
      wake.visible = trail.length > 1; if (wake.visible) { for (let i = 0; i < T; i++) { const q = trail[Math.min(i, trail.length - 1)], w = 1.6 + q.t * 5.5; for (const e of [0, 1]) { const o = (i * 2 + e) * 3; tp[o] = q.x + q.rx * w * (e * 2 - 1); tp[o + 1] = 0.14; tp[o + 2] = q.z + q.rz * w * (e * 2 - 1); ta[i * 2 + e] = i < trail.length ? q.t / 4.2 : 1; } } tg.attributes.position.needsUpdate = tg.attributes.age.needsUpdate = true; }
    },
    /** Falls like the real load and tells where; hot when flames are inside. */
    aim(s, fire, show) {
      ring.visible = show; if (!show) return null; let x = s.x, y = s.y - 2, z = s.z, vx = s.dir.x * s.speed, vy = s.dir.y * s.speed - 3, vz = s.dir.z * s.speed, t = 0; const h = 0.06, w = fire.wind; for (let i = 0; i < 160; i++) { const a = Math.exp(-h * (0.35 + t * 0.5)); vx = w.x + (vx - w.x) * a; vz = w.z + (vz - w.z) * a; vy = Math.max(-38, vy - 9.81 * h); x += vx * h; y += vy * h; z += vz * h; t += h; if (y <= Math.max(0, ground(x, z)) + 4) break; }
      x += s.dir.x * 38; z += s.dir.z * 38;                    // the middle of the wet strip, not its first drop
      let hot = 0; const k = fire.at(x, z), reach = fire.help > 0.5 ? 2 : 1; if (k >= 0) for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) if (fire.heat[k + a + b * 176] > 0) hot++;
      ring.position.set(x, Math.max(0, ground(x, z)) + 7, z); ring.scale.setScalar(20 + (hot ? 3 * Math.sin(uniforms.uTime.value * 12) : 0)); ring.material.color.set(hot ? '#ffe14a' : '#ffffff'); ring.material.opacity = hot ? 1 : 0.65; return { x, z, hot };
    } };
}
