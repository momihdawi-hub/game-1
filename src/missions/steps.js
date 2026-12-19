// When is a job done? Pure geometry on the path flown in one frame, so no speed can skip a step.

// How far past the spot's own radius it still counts, in units. `ball` is a ball. The others are upright
// drums, because water and parcels fall: `up` is how high above the spot it works at least.
// A ring's opening lies inside its ball, so the ball also covers flying through its plane.
const ZONES = {
  ring:   { more: 1, ball: true },
  water:  { more: 1.5, up: 4 },
  fire:   { more: 2, up: 8 },
  parcel: { more: 1.5, ball: true },
  pad:    { more: 1.5, up: 8 },
  sight:  { more: 2, ball: true },
};
export const EVENTS = { ring: 'ring', water: 'scoop', fire: 'splash', parcel: 'pickup', pad: 'drop', sight: 'sight' };

/** Part of the line (t from 0 to 1) where a·t² + 2·h·t + c <= 0, or null. */
function within(a, h, c) {
  if (a < 1e-12) return c <= 0 ? [0, 1] : null;
  const q = h * h - a * c;
  return q < 0 ? null : [(-h - Math.sqrt(q)) / a, (-h + Math.sqrt(q)) / a];
}

/** First moment, from `t0` to 1, at which a plane going from a to b is close enough to the spot; null if never. */
export function reach(spot, a, b, t0 = 0) {
  const zone = ZONES[spot.kind] || ZONES.ring, r = (spot.r || 0) + zone.more;
  const x = a.x - spot.x, y = a.y - spot.y, z = a.z - spot.z, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const k = zone.ball ? 1 : 0;
  const side = within(dx * dx + dz * dz + k * dy * dy, x * dx + z * dz + k * y * dy, x * x + z * z + k * y * y - r * r);
  if (!side) return null;
  let [from, to] = side;
  if (!zone.ball) {
    const up = Math.max(zone.up, r), half = (up + r) / 2, h = y - (up - r) / 2;     // from r below to `up` above
    const level = within(dy * dy, h * dy, h * h - half * half);
    if (!level) return null;
    from = Math.max(from, level[0]); to = Math.min(to, level[1]);
  }
  from = Math.max(from, t0); to = Math.min(to, 1);
  return from <= to ? from : null;
}
