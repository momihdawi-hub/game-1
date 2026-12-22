// The living fire on a grid, the water that falls on it, and the wind. Metres and seconds. No three.js.
import { ground, normal, fuel, TOWN } from './land.js';
export const CELL = 20, W = 176, H = 144, X0 = -W * CELL / 2, Z0 = -H * CELL / 2 + 80;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TICK = 0.25;
const NEAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.7], [1, -1, 0.7], [-1, 1, 0.7], [-1, -1, 0.7]];
export const FIRE = { spread: 0.0024, windPull: 3.3, hill: 1.9, burn: 100, grow: 9, soak: 32, dry: 0.004, spark: 0.00016 };

export function rng(seed = 1) { let q = (seed * 48271) % 2147483647 || 1; return () => (q = q * 48271 % 2147483647) / 2147483647; }
/** Houses of the town: rings of streets on the slope above the harbour. */
export function houses(seed = 5) {
  const r = rng(seed), list = [];
  for (let ring = 0; ring < 5; ring++) { const n = 7 + ring * 5, d = 38 + ring * 40; for (let i = 0; i < n; i++) { const a = (i + 0.5 * (ring % 2) + (r() - 0.5) * 0.35) / n * Math.PI * 2, x = TOWN.x + Math.cos(a) * d * 1.08, z = TOWN.z + Math.sin(a) * d * 0.95, y = ground(x, z); if (y < 3.5 || normal(x, z).y < 0.9) continue; list.push({ x, y, z, turn: -a + Math.PI / 2 + (r() - 0.5) * 0.25, w: 9 + r() * 5, d: 8 + r() * 4, h: 4.6 + (r() < 0.45 ? 3.2 : 0), tint: r(), life: 1, lost: false }); } }
  return list;
}

export function createFire({ seed = 3, wind = { x: 5, z: 3 }, starts = 2, rate = 1, last = 1, size = 6, soft = false, town = houses() } = {}) {
  const n = W * H, r = rng(seed), wood = new Float32Array(n), left = new Float32Array(n), heat = new Float32Array(n), wet = new Float32Array(n), high = new Float32Array(n), burning = new Set();
  const at = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  const mid = (k) => ({ x: X0 + (k % W + 0.5) * CELL, z: Z0 + (Math.floor(k / W) + 0.5) * CELL });
  let forest = 0; for (let k = 0; k < n; k++) { const p = mid(k); high[k] = ground(p.x, p.z); wood[k] = left[k] = fuel(p.x, p.z); if (wood[k] > 0.12) forest++; else wood[k] = left[k] = 0; }
  let clock = 0, lost = 0, gone = 0, time = 0, best = 0; const events = [], parcels = [];
  function light(x, z, hot = 0.35) { const k = at(x, z); if (k < 0 || left[k] <= 0 || heat[k] > 0 || wet[k] > 0.35) return false; heat[k] = hot; burning.add(k); return true; }
  // First fires: in thick forest, upwind of the town, not on top of each other.
  const speed = Math.hypot(wind.x, wind.z) || 1, first = [];
  for (let t = 0; t < 6000 && first.length < starts; t++) { const any = t > 1500 ? r() * 6.283 : 0, c = Math.cos(any), q = Math.sin(any), wx = (wind.x * c - wind.z * q) / speed, wz = (wind.x * q + wind.z * c) / speed, up = 430 + r() * 330, side = (r() - 0.5) * 1100, x = TOWN.x - wx * up - wz * side, z = TOWN.z - wz * up + wx * side,   // nothing burns upwind? then from another side
      k = at(x, z); if (k < 0 || wood[k] < 0.5 || (soft && normal(x, z).y < 0.93) || first.some((q) => Math.hypot(q.x - x, q.z - z) < 380)) continue; first.push({ x, z }); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1]].slice(0, size)) light(x + a * CELL, z + b * CELL, 0.5); }

  function tick(h) {
    for (const k of [...burning]) {
      heat[k] = Math.min(1, heat[k] + h / FIRE.grow * (1 - wet[k])); left[k] -= h / FIRE.burn / last * (0.5 + 0.5 * heat[k]);
      if (left[k] <= 0) { left[k] = 0; heat[k] = 0; burning.delete(k); gone++; continue; }
      const i = k % W, j = (k / W) | 0;
      for (const [a, b, w] of NEAR) {
        const u = i + a, v = j + b, q = v * W + u; if (u < 0 || v < 0 || u >= W || v >= H || heat[q] > 0 || left[q] <= 0) continue;
        const l = Math.hypot(a, b), blow = (a * wind.x + b * wind.z) / l / 8, up = (high[q] - high[k]) / (CELL * l);
        const p = FIRE.spread * rate * w * heat[k] * wood[q] * Math.exp(FIRE.windPull * blow + FIRE.hill * clamp(up, -0.8, 0.9)) * (1 - wet[q]) ** 3;
        if (r() < p * h) { heat[q] = 0.12; burning.add(q); }
      }
      if (heat[k] > 0.8 && r() < FIRE.spark * rate * h * speed) { const p = mid(k), d = 60 + r() * 160; if (light(p.x + wind.x / speed * d + (r() - 0.5) * 70, p.z + wind.z / speed * d + (r() - 0.5) * 70, 0.15)) events.push({ type: 'spark' }); }
    }
    for (const b of town) { if (b.lost) continue; let hot = 0; const i = Math.floor((b.x - X0) / CELL), j = Math.floor((b.z - Z0) / CELL); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) hot += heat[(j + c) * W + i + a] || 0; if (hot > 0.4) { b.life -= hot * 0.016 * h * (1 - (wet[j * W + i] || 0)); if (!b.warned) { b.warned = true; events.push({ type: 'danger', x: b.x, z: b.z }); } } else b.life = Math.min(1, b.life + 0.01 * h); if (b.life <= 0) { b.lost = true; lost++; events.push({ type: 'house', x: b.x, y: b.y, z: b.z }); for (const o of town) if (!o.lost && Math.hypot(o.x - b.x, o.z - b.z) < 34) o.life -= 0.3; } }
    for (let k = 0; k < n; k++) if (wet[k] > 0) wet[k] = Math.max(0, wet[k] - FIRE.dry * h);
    best = Math.max(best, burning.size);
  }
  /** Water arriving on the ground: kilograms spread over a circle. */
  function pour(x, z, kg, wide) {
    if (me.help > 0) { let near = 30 + 55 * me.help, to = null; for (const k of burning) { const p = mid(k), d = Math.hypot(p.x - x, p.z - z); if (d < near) { near = d; to = p; } } if (to) { x += (to.x - x) * 0.8 * me.help; z += (to.z - z) * 0.8 * me.help; } kg *= 1 + me.help; }
    const c = Math.ceil(wide / CELL), i0 = Math.floor((x - X0) / CELL), j0 = Math.floor((z - Z0) / CELL); let sum = 0, killed = 0, steam = 0; const list = [];
    for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= W || j >= H) continue; const p = mid(j * W + i), d = Math.hypot(p.x - x, p.z - z), w = Math.max(0, 1 - (d / (wide + CELL * 0.6)) ** 2); if (w) { list.push([j * W + i, w]); sum += w; } }
    for (const [k, w] of list) { const much = kg * w / sum / FIRE.soak; wet[k] = Math.min(1, wet[k] + much * 0.8); if (heat[k] > 0) { steam += Math.min(heat[k], much); heat[k] -= much * 1.25; if (heat[k] <= 0) { heat[k] = 0; burning.delete(k); killed++; } } }
    return { killed, steam };
  }
  const me = {
    help: 0, wood, left, heat, wet, high, town, wind, parcels, events, forest, first, light, pour, at, mid,
    /** Water leaving the plane. It keeps the plane's speed, slows in the air, drifts and spreads. */
    release(p, v, kg) { parcels.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, kg, age: 0, from: p.y }); },
    update(dt) {
      time += dt; clock += dt; while (clock >= TICK) { clock -= TICK; tick(TICK); }
      const hits = [];
      for (let i = parcels.length - 1; i >= 0; i--) {
        const p = parcels[i], a = Math.exp(-dt * (0.35 + p.age * 0.5)); p.vx = wind.x + (p.vx - wind.x) * a; p.vz = wind.z + (p.vz - wind.z) * a; p.vy = Math.max(-38, p.vy - 9.81 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.age += dt;
        const g = Math.max(0, ground(p.x, p.z)); if (p.y <= g + 4) { const fall = p.from - g, wide = 13 + fall * 0.2, got = pour(p.x, p.z, p.kg * clamp(1.15 - fall / 170, 0.06, 1), wide); hits.push({ x: p.x, y: g, z: p.z, wide, ...got }); parcels[i] = parcels[parcels.length - 1]; parcels.pop(); }
      }
      return hits;
    },
    /** Rising hot air for the plane: metres per second squared. */
    air(s) { let hot = 0; const i = Math.floor((s.x - X0) / CELL), j = Math.floor((s.z - Z0) / CELL); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) hot += heat[(j + b) * W + i + a] || 0; const f = clamp(hot / 9, 0, 1) * clamp(1 - s.agl / 210, 0, 1), t = s.time; return f < 0.01 ? null : { x: f * 5 * Math.sin(t * 7.3), y: f * (4.5 + 8 * Math.sin(t * 5.1) * Math.sin(t * 2.3)), z: f * 5 * Math.cos(t * 6.1) }; },
    get burning() { return burning; }, get lost() { return lost; }, get gone() { return gone; }, get time() { return time; }, get peak() { return best; },
  };
  return me;
}
