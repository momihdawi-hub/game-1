// What shows the way: rings, arrows and the pin over the target. Mint with a navy outline, so they read on any wall.
import { still } from './air.js';
const RINGS = 18, ARROWS = 7, NAVY = 'vec3(.07,.10,.24)', MINT = 'vec3(.32,.96,.75)';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createRings(THREE, time) {
  // A torus and, inside it, a thin film of light.
  const tube = new THREE.TorusGeometry(1, 0.062, 10, 56), film = new THREE.RingGeometry(0.62, 0.98, 48, 1), geo = new THREE.BufferGeometry(), p = [], n = [], k = [], idx = [];
  [tube, film].forEach((g, part) => { const at = p.length / 3, a = g.attributes; p.push(...a.position.array); n.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) k.push(part); for (let i = 0; i < g.index.count; i++) idx.push(at + g.index.getX(i)); g.dispose(); });
  const f = (a, s) => new THREE.Float32BufferAttribute(a, s); geo.setAttribute('position', f(p, 3)); geo.setAttribute('normal', f(n, 3)); geo.setAttribute('part', f(k, 1)); geo.setIndex(idx);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('look', look);      // bright, alpha, phase, gold
  const mesh = still(new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uTime: time },
    vertexShader: `attribute float part;attribute vec4 look;varying vec3 n,v,l;varying vec4 k;varying float f;
void main(){l=position;k=look;f=part;vec3 p=position;if(part<.5){vec3 m=vec3(normalize(p.xy),0.);p=m+(p-m)*mix(.62,1.12,look.x);}vec4 w=instanceMatrix*vec4(p,1.);n=normalize(mat3(instanceMatrix)*normal);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uTime;varying vec3 n,v,l;varying vec4 k;varying float f;
void main(){float a=atan(l.y,l.x),b=k.x;vec3 mint=mix(${MINT},vec3(1.,.89,.30),k.w);
if(f>.5){float r=length(l.xy);gl_FragColor=vec4(mint,smoothstep(.62,.98,r)*k.y*(.05+.30*b*(.75+.25*sin(uTime*5.))));return;}
float nv=abs(dot(normalize(n),normalize(v)));vec3 c=mix(mint,vec3(1.),smoothstep(.55,1.,n.y*.6+nv*.5)*.65);
float run=smoothstep(.42,.5,abs(fract(a*1.909+uTime*.5+k.z)-.5));c=mix(c,vec3(1.),run*b*.8);c*=mix(.9,1.+.08*sin(uTime*6.),b);
c=mix(${NAVY},c,smoothstep(.34,.50,nv));gl_FragColor=vec4(c,k.y);}`,
  }), RINGS), 8, 'rings');
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0;
  const slots = Array.from({ length: RINGS }, () => ({ on: false, x: 0, y: 0, z: 0, heading: 0, r: 1, state: '', bright: 0, alpha: 0, pop: 0, seen: false, flat: false })), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(); let clock = 0;
  function show(o) {
    let s = slots.find((t) => t.on && !t.pop && Math.abs(t.x - o.x) + Math.abs(t.y - o.y) + Math.abs(t.z - o.z) < 0.05);
    if (!s) { if (o.state === 'done') return; s = slots.find((t) => !t.on); if (!s) return; s.on = true; s.alpha = s.bright = s.pop = 0; }
    s.x = o.x; s.y = o.y; s.z = o.z; s.heading = o.heading || 0; s.r = o.r || 3; s.flat = !!o.flat; s.seen = true; if (o.state === 'done') s.pop ||= 0.001; else s.state = o.state || 'later';
  }
  return {
    mesh, clear() { for (const s of slots) s.on = false; },
    /** The whole list each time. state: next, later, zone (round a target), done. One that leaves the list as `next` bursts. */
    set(list, more) {
      for (const s of slots) s.seen = false; for (const o of list) show(o); if (more) show(more);
      for (const s of slots) if (s.on && !s.seen && !s.pop) { if (s.state === 'next') s.pop = 0.001; else s.state = 'gone'; }
    },
    update(dt) {
      clock += dt; let i = 0;
      for (const s of slots) {
        if (!s.on) continue; const next = s.state === 'next', k = 1 - Math.exp(-dt * 7); let r = s.r;
        s.bright += ((next ? 1 : 0) - s.bright) * k; s.alpha += ((next ? 1 : s.state === 'gone' ? 0 : 0.55) - s.alpha) * k;
        if (s.state === 'gone' && s.alpha < 0.03) { s.on = false; continue; }
        if (s.pop) { s.pop += dt / 0.45; if (s.pop >= 1) { s.on = false; continue; } r *= 1 + 0.55 * (1 - (1 - s.pop) ** 3); } else if (next) r *= 1 + 0.035 * Math.sin(clock * 5);
        e.set(s.flat ? -Math.PI / 2 : 0, s.heading, 0, 'YXZ'); mesh.setMatrixAt(i, m.compose(at.set(s.x, s.y, s.z), q.setFromEuler(e), size.setScalar(r))); look.setXYZW(i++, s.pop ? 1 : s.bright, s.pop ? (1 - s.pop) * s.alpha : s.alpha, s.x * 0.1, s.pop ? 0.7 : 0);
      }
      mesh.count = i; mesh.visible = i > 0; if (i) { mesh.instanceMatrix.needsUpdate = true; look.needsUpdate = true; }
    },
  };
}

/** Arrowheads that run along the way, in a soft bend out of the plane's own direction. */
export function createArrows(THREE) {
  const p = [], c = [], chevron = (s, y, col, w) => { const at = p.length / 3; for (const [x, z] of [[-1, 0.55], [0, -0.45], [1, 0.55], [1, 0.02], [0, -1], [-1, 0.02]]) { p.push(x * (1 + s), y, (z + 0.2) * (1 + s) - 0.2 + (z === -0.45 || z === 0.55 ? w : -w)); c.push(...col); } return [0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4].map((i) => at + i); };
  const geo = new THREE.BufferGeometry(); geo.setIndex([...chevron(0.12, 0, [0.07, 0.1, 0.24], 0.1), ...chevron(0, 0.03, [0.32, 0.96, 0.75], 0)]);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('tone', new THREE.Float32BufferAttribute(c, 3));
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(ARROWS), 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('fade', fade);
  const mesh = still(new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 tone;attribute float fade;varying vec4 c;void main(){c=vec4(tone,fade);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;}',
  }), ARROWS), 9, 'arrows'); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0;
  const way = new Float32Array(3 * 40), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3(); let n = 0, flow = 0, alpha = 0, want = 0;
  const point = (x, y, z) => { if (n < 40) { way[n * 3] = x; way[n * 3 + 1] = y; way[n * 3 + 2] = z; n++; } }, gap = (k) => Math.hypot(way[k * 3] - way[k * 3 - 3], way[k * 3 + 1] - way[k * 3 - 2], way[k * 3 + 2] - way[k * 3 - 1]);
  return {
    mesh, clear() { want = alpha = 0; mesh.visible = false; },
    set(points, s) {
      if (!points?.length || !s) { want = 0; return; } want = 1; n = 0;
      const a = points[0], k = Math.min(Math.hypot(a.x - s.x, a.y - s.y, a.z - s.z) * 0.5, 9), bx = s.x - Math.sin(s.heading) * k, bz = s.z - Math.cos(s.heading) * k, by = s.y + Math.sin(s.pitch) * k;
      for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; point(u * u * s.x + 2 * u * t * bx + t * t * a.x, u * u * s.y + 2 * u * t * by + t * t * a.y, u * u * s.z + 2 * u * t * bz + t * t * a.z); }
      for (let i = 1; i < points.length; i++) point(points[i].x, points[i].y, points[i].z);
    },
    update(dt) {
      alpha += (want - alpha) * (1 - Math.exp(-dt * 6)); mesh.visible = alpha > 0.02 && n > 1; if (!mesh.visible) return; flow = (flow + dt * 5) % 3.6;
      let all = 0, i = 0, k = 1, done = 0; for (let j = 1; j < n; j++) all += gap(j);
      for (let j = 0; j < ARROWS; j++) {
        const d = 6 + j * 3.6 + flow; if (d > all - 3) break; let l = 0;
        for (; k < n; k++) { l = gap(k); if (done + l >= d) break; done += l; } if (k >= n) break;
        const o = k * 3, dx = way[o] - way[o - 3], dy = way[o + 1] - way[o - 2], dz = way[o + 2] - way[o - 1], t = (d - done) / (l || 1), far = (d - 6) / (ARROWS * 3.6);
        e.set(Math.asin(clamp(dy / (l || 1), -1, 1)) + 0.42, Math.atan2(-dx, -dz), 0);          // tilted up, so it reads from behind
        mesh.setMatrixAt(i, m.compose(at.set(way[o - 3] + dx * t, way[o - 2] + dy * t - 0.55, way[o - 1] + dz * t), q.setFromEuler(e), one.setScalar(0.72))); fade.array[i++] = alpha * Math.min(1, far * 7) * (1 - far * far);
      }
      mesh.count = i; mesh.visible = i > 0; mesh.instanceMatrix.needsUpdate = fade.needsUpdate = true;
    },
  };
}

/** A pin over the target. Behind a wall it stays as a pale shape. Never gets too small to see. */
export function createPin(THREE, time) {
  const line = [[0, -1], [0.16, -0.72], [0.42, -0.2], [0.55, 0.2], [0.5, 0.52], [0.3, 0.75], [0, 0.84]].map((v) => new THREE.Vector2(...v)), geo = new THREE.LatheGeometry(line, 20), group = still(new THREE.Group(), 0, 'pin'), at = { value: new THREE.Vector4() };
  const make = (back) => still(new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: !back, depthFunc: back ? THREE.GreaterDepth : THREE.LessEqualDepth, toneMapped: false, uniforms: { at, uTime: time },
    vertexShader: 'uniform vec4 at;varying vec3 n,v;void main(){n=normal;vec3 w=at.xyz+position*at.w;v=cameraPosition-w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 n,v;void main(){vec3 m=normalize(n);float nv=dot(m,normalize(v));vec3 c=mix(${MINT}*.82,${MINT},smoothstep(-.4,.4,m.y));c=mix(c,vec3(1.),smoothstep(.75,.95,nv*.6+m.y*.5));c=mix(${NAVY},c,smoothstep(.30,.42,nv));gl_FragColor=vec4(c,${back ? '.34' : '1.'});}`,
  })), back ? 19 : 20, back ? 'pin behind' : 'pin front');
  group.add(make(true), make(false)); group.visible = false; let goal = null, size = 0;
  return {
    group, clear() { goal = null; size = 0; group.visible = false; }, set(t) { if (t && goal?.id !== t.id) size = 0; goal = t || null; },
    update(dt, t, camera) {
      size += ((goal ? 1 : 0) - size) * (1 - Math.exp(-dt * 8)); group.visible = !!goal && size > 0.02; if (!goal) return;
      const up = { ring: (goal.r || 3) + 1.4, fire: (goal.r || 3) * 0.95 + 1.6, runway: 3.4 }[goal.kind] ?? 2.8, d = Math.hypot(goal.x - camera.position.x, goal.y - camera.position.y, goal.z - camera.position.z), s = clamp(d * 0.034, 0.5, 3) * size;
      at.value.set(goal.x, Math.min(goal.y + up + s * 0.6, goal.z < 30 ? 24.6 - s : 1e3) + Math.sin(t * 3.4) * 0.22 * s, goal.z, s);
    },
  };
}
