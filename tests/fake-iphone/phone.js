// The phone in the flat: where it is held at each moment (walks) and what ARKit would tell the viewer about it. No page, no messages.
//   const phone = createPhone({ walk: 'living', seed: 1, noise: 1, drift: 0, jump: null, aspect: 390 / 844, origin: 1.6 });
//   phone.at(t)      → { timestamp ms, light_intensity, camera_transform, camera_view, projection_camera }, all as the Swift code sends it
//   phone.hit(x, y)  → [{ world_transform, uuid? }] for a point of the screen, 0..1 from the top left
//   phone.world(p), phone.toFlat(p) → between the flat's metres and ARKit's world, as they are now
//   phone.truth()    → { floor, boxes, rooms, doors } in ARKit's world, boxes as { name, x, y (bottom), z, w, h, d, ry }
// drift: the world slides by this many metres a minute. jump: { at: seconds, dx, dy, dz, turn }: the tracking finds itself again.
import { createFlat, random } from './flat.js';

// Seconds, then where the phone is (x y z), then the point it looks at (x y z). Flat metres.
export const WALKS = {
  still: [[0, 3.1, 1.4, 3.6, 1.9, 0.3, 2.9]],
  turn: [[0, 2.6, 1.45, 2.0, 1.9, 0.2, 2.9], [2, 2.6, 1.45, 2.0, 1.2, 0.5, 4.5], [4, 2.6, 1.45, 2.0, 0.1, 0.5, 2.8], [6, 2.6, 1.45, 2.0, 0.7, 0.5, 1.0], [8, 2.6, 1.45, 2.0, 1.9, 0.9, 0], [10, 2.6, 1.45, 2.0, 3.6, 0.7, 0.6], [12, 2.6, 1.45, 2.0, 3.8, 0.6, 2.6], [14, 2.6, 1.45, 2.0, 3.2, 0.2, 4.0], [16, 2.6, 1.45, 2.0, 1.9, 0.2, 2.9]],
  living: [[0, 3.3, 1.45, 4.0, 2.3, 0, 3.0], [3, 3.2, 1.45, 3.7, 1.9, 0.42, 2.9], [6, 3.1, 1.45, 3.4, 1.6, 0.4, 4.5], [9, 3.0, 1.4, 3.0, 0.5, 0.45, 4.3], [12, 2.9, 1.4, 2.4, 0.2, 0.6, 3.4], [15, 2.7, 1.45, 1.8, 0.1, 1.1, 2.6], [18, 2.2, 1.45, 1.7, 0.7, 0.45, 1.1], [21, 1.9, 1.45, 1.8, 1.0, 0.9, 0], [24, 1.8, 1.45, 1.9, 2.9, 0.8, 0], [27, 1.7, 1.45, 2.0, 3.6, 0.5, 0.6], [30, 1.6, 1.45, 2.1, 3.8, 0.45, 2.4], [33, 1.9, 1.45, 2.0, 3.8, 0.8, 3.4], [36, 2.7, 1.45, 2.3, 3.4, 0.2, 4.3], [40, 2.8, 1.45, 2.3, 1.9, 0.2, 3.0]],
  sofa: [[0, 3.0, 1.45, 3.3, 1.8, 0, 2.4], [3, 2.75, 1.45, 3.5, 1.4, 0.45, 4.4], [6, 1.7, 1.4, 3.6, 1.6, 0.4, 2.6], [8, 1.5, 1.05, 4.3, 2.2, 0.4, 2.2], [10, 1.5, 1.05, 4.4, 2.6, 0.5, 1.2], [20, 1.5, 1.05, 4.4, 2.4, 0.4, 1.6]],
  home: [[0, 3.3, 1.45, 4.0, 2.3, 0, 3.0], [4, 3.1, 1.45, 3.4, 1.6, 0.4, 4.5], [8, 2.9, 1.4, 2.4, 0.2, 0.5, 3.4], [12, 2.5, 1.45, 1.8, 0.7, 0.45, 1.1], [16, 1.9, 1.45, 1.8, 2.4, 0.8, 0], [20, 1.7, 1.45, 2.0, 3.8, 0.5, 2.4], [24, 2.9, 1.45, 3.2, 4.0, 0.6, 4.1], [27, 3.6, 1.45, 4.05, 5.2, 0.3, 4.0], [30, 4.6, 1.45, 4.0, 5.2, 0.5, 4.3], [33, 4.75, 1.45, 3.2, 4.8, 0.2, 1.2], [36, 4.9, 1.45, 2.45, 7.0, 0.3, 2.5], [39, 5.9, 1.45, 2.4, 8.0, 0.5, 3.0], [43, 6.3, 1.45, 2.0, 7.9, 0.6, 1.3], [47, 6.2, 1.45, 2.4, 8.6, 0.6, 2.9], [51, 6.2, 1.45, 2.9, 6.6, 0.8, 4.4], [55, 6.1, 1.45, 3.0, 8.7, 0.5, 4.1], [59, 6.2, 1.45, 2.4, 5.5, 0.4, 2.4], [63, 4.8, 1.45, 2.6, 4.7, 0.3, 4.4], [67, 4.5, 1.45, 4.0, 2.4, 0.3, 3.2], [71, 3.3, 1.45, 3.7, 1.9, 0.3, 2.9]],
};
const SHAKE = { hand: 0.0025, turn: 0.004, step: 0.012 };       // m, radians, m: nobody holds a phone still
const FOCAL = 1.51, SHIFT = [0.004, -0.007];                    // iPhone main camera held upright; its middle is never exactly the middle of the picture

// 4x4, column order.
export const times = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const back = (m) => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m; return [a, d, g, 0, b, e, h, 0, c, f, i, 0, -(a * x + b * y + c * z), -(d * x + e * y + f * z), -(g * x + h * y + i * z), 1]; };   // turned and moved only
export const move = (m, p) => ({ x: m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12], y: m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13], z: m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14] });
export const turnOnly = (m, p) => ({ x: m[0] * p.x + m[4] * p.y + m[8] * p.z, y: m[1] * p.x + m[5] * p.y + m[9] * p.z, z: m[2] * p.x + m[6] * p.y + m[10] * p.z });
const placed = (x, y, z, ry = 0) => { const s = Math.sin(ry), k = Math.cos(ry); return [k, 0, -s, 0, 0, 1, 0, 0, s, 0, k, 0, x, y, z, 1]; };

/** Where the phone of a walk is after t seconds, in the flat: { x, y, z, yaw, pitch, roll }. */
export function walkAt(walk, t) {
  const n = walk.length, i = Math.max(0, walk.findLastIndex((w) => w[0] <= t)), a = walk[i], b = walk[Math.min(n - 1, i + 1)], s = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0, p = walk[Math.max(0, i - 1)], q = walk[Math.min(n - 1, i + 2)];
  const way = (k) => { if (s <= 0) return a[k]; const ma = (b[k] - p[k]) / Math.max(1e-6, b[0] - p[0]), mb = (q[k] - a[k]) / Math.max(1e-6, q[0] - a[0]), T = b[0] - a[0], s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * T * ma + (3 * s2 - 2 * s3) * b[k] + (s3 - s2) * T * mb; };
  // Looking is turned as an angle, the short way round, so nobody's phone spins when the looked-at point passes close by.
  const aim = (w) => { const x = w[4] - w[1], y = w[5] - w[2], z = w[6] - w[3]; return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; }, A = aim(a), B = aim(b), e = s * s * (3 - 2 * s);
  const round = Math.atan2(Math.sin(B[0] - A[0]), Math.cos(B[0] - A[0])), pace = Math.min(1, Math.hypot(b[1] - a[1], b[3] - a[3]) / Math.max(0.1, b[0] - a[0]) / 0.5) * Math.sin(Math.PI * s);
  const w = (f, o) => Math.sin(t * f + o) * 0.6 + Math.sin(t * f * 2.3 + o * 3) * 0.4;
  return { x: way(1) + w(3.1, 1) * SHAKE.hand, y: way(2) + w(3.7, 2) * SHAKE.hand + Math.abs(Math.sin(t * 5.6)) * SHAKE.step * Math.max(0, pace), z: way(3) + w(2.9, 3) * SHAKE.hand, yaw: A[0] + round * e + w(2.3, 4) * SHAKE.turn, pitch: A[1] + (B[1] - A[1]) * e + w(2.7, 5) * SHAKE.turn, roll: w(1.9, 6) * SHAKE.turn * 2 };
}
export function poseMatrix({ x, y, z, yaw = 0, pitch = 0, roll = 0 }) {
  const c = Math.cos(pitch), s = Math.sin(pitch), k = Math.cos(roll), r = Math.sin(roll);
  return times(placed(x, y, z, yaw), times([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1], [k, r, 0, 0, -r, k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
}

export function createPhone({ walk = 'living', seed = 1, noise = 1, drift = 0, jump = null, aspect = 390 / 844, origin = 1.6, rays = 12 } = {}) {
  const path = Array.isArray(walk) ? walk : WALKS[walk], flat = createFlat({ seed, noise, learn: false }), rnd = random(seed + 77);
  if (!path) throw new Error(`no walk called "${walk}": ${Object.keys(WALKS).join(', ')}`);
  const first = walkAt(path, 0), home = times(placed(0, origin, 0), back(placed(first.x, first.y, first.z, first.yaw)));        // ARKit starts at the phone, looking along -z
  const projection = [FOCAL / aspect, 0, 0, 0, 0, FOCAL, 0, 0, SHIFT[0], SHIFT[1], -(1000 + 0.01) / (1000 - 0.01), -1, 0, 0, -2 * 1000 * 0.01 / (1000 - 0.01), 0];
  let t = 0, held = null, real = poseMatrix(first), slip = home, extra = null, lastLook = -1;
  const ray = (x, y) => turnOnly(real, { x: (x * 2 - 1 + projection[8]) / projection[0], y: (1 - y * 2 + projection[9]) / projection[5], z: -1 });
  const eye = () => ({ x: real[12], y: real[13], z: real[14] });

  function at(now) {
    t = now; real = poseMatrix(held ? { ...held, x: held.x + Math.sin(t * 3) * 0.002, y: held.y + Math.sin(t * 3.7) * 0.002 } : walkAt(path, t));
    const j = extra && t >= extra.at ? extra : jump && t >= jump.at ? jump : null, m = drift * t / 60;
    slip = times(placed(m * 0.8 + (j?.dx || 0), m * 0.1 + (j?.dy || 0), m * 0.6 + (j?.dz || 0), drift * t / 60 * 0.1 + (j?.turn || 0)), home);
    const looks = lastLook < 0 ? 1 : Math.min(8, Math.round((t - lastLook) * 60)); if (looks > 0) { lastLook = t; for (let i = 0; i < rays * looks; i++) flat.look(eye(), ray(rnd(), rnd())); }
    const camera = times(slip, real), room = real[12] > 4.05 && real[12] < 5.45 ? 520 : real[12] > 5.45 ? 780 : 960;
    return { timestamp: 51000000 + t * 1000, light_intensity: room + Math.sin(t * 0.7) * 25, camera_transform: camera, camera_view: back(camera), projection_camera: projection };
  }
  function hit(x, y) {
    return flat.cast(eye(), ray(x, y)).map((h) => {
      const n = turnOnly(slip, h.normal), p = move(slip, h.point), a = Math.abs(n.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      let X = { x: a.y * n.z - a.z * n.y, y: a.z * n.x - a.x * n.z, z: a.x * n.y - a.y * n.x }; const l = Math.hypot(X.x, X.y, X.z); X = { x: X.x / l, y: X.y / l, z: X.z / l };
      const Z = { x: X.y * n.z - X.z * n.y, y: X.z * n.x - X.x * n.z, z: X.x * n.y - X.y * n.x };
      return { world_transform: [X.x, X.y, X.z, 0, n.x, n.y, n.z, 0, Z.x, Z.y, Z.z, 0, p.x, p.y, p.z, 1], ...(h.id ? { uuid: h.id } : {}) };
    });
  }
  const world = (p) => move(slip, { y: 0, ...p }), ry = () => Math.atan2(slip[8], slip[0]);
  const put = (o) => ({ ...o, ...world(o), ry: ry() });
  at(0);
  return {
    at, hit, ray, world, flat, projection, duration: path.at(-1)[0], toFlat: (p) => move(back(slip), p),
    truth: () => ({ floor: world({ x: 0, z: 0 }).y, ceiling: flat.ceiling, boxes: flat.boxes.map(put), rooms: flat.rooms.map(put), doors: flat.doors.map(put) }),
    /** Hold the phone somewhere by hand: { x, y, z, yaw, pitch } in the flat; null goes on with the walk. */
    hold: (pose) => { held = pose; }, jump: (by) => { extra = { at: t, ...by }; },
    get time() { return t; }, get real() { return real; },
  };
}
