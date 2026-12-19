// A fixed number of particles in flat arrays. Nothing is made while flying. No three.js.
// Kinds tell the shader what to draw and this file how they move.
export const KIND = { dust: 0, drop: 1, confetti: 2, steam: 3, ember: 4, ripple: 5, glint: 6 };
//              gravity, drag, grows, floats
const WAYS = [[0.6, 2.6, 1.3], [-17, 0.15, -0.25], [-5, 1.7, 0], [2.2, 1.3, 1.6], [2.5, 0.8, -0.8], [0, 0, 2.2], [0, 0, 0]];

export function createPool(size) {
  const pos = new Float32Array(size * 4), tint = new Float32Array(size * 4), info = new Float32Array(size * 4);   // xyz+size, rgb+alpha, kind+spin+age+seed
  const move = new Float32Array(size * 8);                                   // vx vy vz, first size, first alpha, life, age, floor
  let count = 0, seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const take = (a, n, to, from) => { for (let i = 0; i < n; i++) a[to * n + i] = a[from * n + i]; };
  return {
    pos, tint, info, size, rnd, get count() { return count; }, clear() { count = 0; },
    /** A full pool gives up its oldest-looking one, so new things always show. */
    add(kind, x, y, z, vx, vy, vz, s, r, g, b, alpha, life, floor = -1e6) {
      let i = count; if (i < size) count++; else { let best = -1; for (let k = 0; k < size; k++) { const a = move[k * 8 + 6] / move[k * 8 + 5]; if (a > best) { best = a; i = k; } } }
      const p = i * 4, m = i * 8;
      pos[p] = x; pos[p + 1] = y; pos[p + 2] = z; pos[p + 3] = s; tint[p] = r; tint[p + 1] = g; tint[p + 2] = b; tint[p + 3] = alpha;
      info[p] = kind; info[p + 1] = rnd() * 6.283; info[p + 2] = 0; info[p + 3] = rnd();
      move[m] = vx; move[m + 1] = vy; move[m + 2] = vz; move[m + 3] = s; move[m + 4] = alpha; move[m + 5] = life; move[m + 6] = 0; move[m + 7] = floor;
    },
    step(dt) {
      for (let i = 0; i < count; i++) {
        const p = i * 4, m = i * 8, age = move[m + 6] += dt, life = move[m + 5];
        if (age >= life) { count--; if (i < count) { take(pos, 4, i, count); take(tint, 4, i, count); take(info, 4, i, count); take(move, 8, i, count); } i--; continue; }
        const way = WAYS[info[p]], k = age / life, slow = Math.exp(-way[1] * dt);
        move[m] *= slow; move[m + 1] = move[m + 1] * slow + way[0] * dt; move[m + 2] *= slow;
        pos[p] += move[m] * dt; pos[p + 1] += move[m + 1] * dt; pos[p + 2] += move[m + 2] * dt;
        if (pos[p + 1] < move[m + 7]) { pos[p + 1] = move[m + 7]; move[m] *= 0.5; move[m + 1] = 0; move[m + 2] *= 0.5; if (info[p] === KIND.drop) move[m + 6] = Math.max(age, life - 0.12); }
        pos[p + 3] = move[m + 3] * (1 + way[2] * k); tint[p + 3] = move[m + 4] * Math.min(1, k * 14) * (1 - k * k); info[p + 1] += dt * (3 + info[p + 3] * 6); info[p + 2] = k;
      }
    },
  };
}
