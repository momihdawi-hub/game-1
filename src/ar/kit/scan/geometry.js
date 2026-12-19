// Small shapes seen from above. A frame is an angle `a`: u = along (cos a, sin a) in (x, z), v = across (-sin a, cos a).
export const TURN = Math.PI / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const turnBack = (a, whole = 2 * Math.PI) => a - whole * Math.round(a / whole);                 // to -whole/2 … whole/2
export const frame = (a) => { const c = Math.cos(a), s = Math.sin(a); return { a, c, s, u: (p) => p.x * c + p.z * s, v: (p) => p.z * c - p.x * s, at: (u, v) => ({ x: u * c - v * s, z: u * s + v * c }) }; };
export const sorted = (list) => Float64Array.from(list).sort();
export const median = (list) => { const s = sorted(list); return s.length ? s[s.length >> 1] : 0; };
/** The middle value when every value has a weight: [value, weight]. */
export function middle(pairs) { pairs.sort((a, b) => a[0] - b[0]); let half = pairs.reduce((a, p) => a + p[1], 0) / 2; for (const [v, w] of pairs) if ((half -= w) <= 0) return v; return pairs.at(-1)?.[0] ?? 0; }
/** The ends of an evenly covered stretch: leaves out q at both sides and puts the missing length back, so a few wrong points do not matter. */
export function span(values, q = 0.06) {
  const s = sorted(values), n = s.length; if (!n) return [0, 0];
  const a = s[Math.floor(q * (n - 1))], b = s[Math.ceil((1 - q) * (n - 1))], more = (b - a) / (1 - 2 * q) * q; return [a - more, b + more];
}
/** A rectangle in a frame → a box of the room model {x, z, w, d, ry}. */
export function toBox(f, [u0, u1], [v0, v1]) { return { ...f.at((u0 + u1) / 2, (v0 + v1) / 2), w: u1 - u0, d: v1 - v0, ry: -f.a }; }
/** Back again, in the box's own frame. */
export function fromBox(b) { const f = frame(-b.ry), u = f.u(b), v = f.v(b); return { f, u0: u - b.w / 2, u1: u + b.w / 2, v0: v - b.d / 2, v1: v + b.d / 2 }; }
export const within = (r, p, grow = 0) => { const u = r.f.u(p), v = r.f.v(p); return u > r.u0 - grow && u < r.u1 + grow && v > r.v0 - grow && v < r.v1 + grow; };
/** Share of the smaller footprint that lies in the other one, and intersection over union. */
export function overlap(a, b) {
  const [s, l] = a.w * a.d < b.w * b.d ? [a, b] : [b, a], S = fromBox(s), L = fromBox(l); let n = 0; const N = 12;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (within(L, S.f.at(S.u0 + (i + 0.5) / N * s.w, S.v0 + (j + 0.5) / N * s.d))) n++;
  const share = n / N / N, I = share * s.w * s.d; return { share, iou: I / (a.w * a.d + b.w * b.d - I) };
}
/** The part of a ray inside a box footprint and between two heights: [t0, t1] or null. o: index of the ray in the data. */
export function through(D, o, r, y0, y1) {
  const { f } = r, ex = D[o], ey = D[o + 1], ez = D[o + 2], dx = D[o + 3] - ex, dy = D[o + 4] - ey, dz = D[o + 5] - ez; let a = 0, b = 1;
  const cut = (p, d, lo, hi) => { if (Math.abs(d) < 1e-9) return p > lo && p < hi; const i = (lo - p) / d, j = (hi - p) / d; a = Math.max(a, Math.min(i, j)); b = Math.min(b, Math.max(i, j)); return a < b; };
  return cut(ex * f.c + ez * f.s, dx * f.c + dz * f.s, r.u0, r.u1) && cut(ez * f.c - ex * f.s, dz * f.c - dx * f.s, r.v0, r.v1) && cut(ey, dy, y0, y1) ? [a, b] : null;
}
