// Pure shaping of steering: no page, no three.js. Screen axes: x right, y up, z out of the glass.
// Distances are CSS px for the thumb and radians for tilt; the shaping is the same.

export const RIM = 56           // px from the base to full deflection
export const DEAD = 0.09        // part of the rim that does nothing
export const TILT_FULL = 0.4    // radians (23 degrees) to full deflection, short of the angle where a phone rotates its screen
export const TILT_DEAD = 0.07

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Higher sensitivity needs less travel: 0.5 → ×1.41, 1 → ×1, 1.5 → ×0.82. */
export const reach = sensitivity => 1 / Math.sqrt(clamp(Number(sensitivity) || 1, 0.5, 1.5))

/** 0..1 travel to 0..1 output: nothing in the dead zone, gentle first, full at the rim. */
export function curve(travel, dead = DEAD) {
  const t = clamp((travel - dead) / (1 - dead), 0, 1)
  return t * (0.55 + 0.45 * t * t)
}

/**
 * Offset from the centre (x right, y up) to steering, length 0..1.
 * Directions lean a little towards the nearest axis, because a thumb moves in an
 * arc and a sideways drag should turn without also climbing.
 */
export function shape(x, y, full = RIM, dead = DEAD) {
  const out = curve(Math.hypot(x, y) / full, dead)
  if (!out) return { x: 0, y: 0 }
  let a = Math.atan2(y, x)
  a -= 0.125 * Math.sin(4 * a)
  return { x: out * Math.cos(a), y: out * Math.sin(a) }
}

/** Where the base goes so the thumb is never past the rim. */
export function follow(base, thumb, rim = RIM) {
  const dx = thumb.x - base.x, dy = thumb.y - base.y, d = Math.hypot(dx, dy)
  if (d <= rim) return base
  const k = (d - rim) / d
  return { x: base.x + dx * k, y: base.y + dy * k }
}

/** Exponential smoothing: the same result at any frame rate. tau in seconds. */
export function smooth(value, target, dt, tau) {
  if (!(dt > 0)) return value
  const v = target + (value - target) * Math.exp(-dt / tau)
  return Math.abs(v - target) < 0.002 ? target : v
}

/**
 * Which way is up, seen from the phone, from deviceorientation degrees.
 * beta and gamma each jump when the phone is vertical; this vector does not.
 */
export function upVector(beta, gamma) {
  const b = beta * Math.PI / 180, g = gamma * Math.PI / 180
  return [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]
}

/** Phone axes to screen axes. angle: 0 upright, 90 turned left, 270 or -90 turned right. */
export function toScreen([x, y, z], angle) {
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
  return [x * c - y * s, x * s + y * c, z]
}

/** The same lean after the screen rotates, without the old sideways part. */
export function levelSides([, y, z]) {
  const d = Math.hypot(y, z)
  return d < 0.1 ? null : [0, y / d, z / d]
}

/**
 * Radians tilted from neutral: x right side down, y top edge towards the player (climb).
 * Measured along the sphere around neutral, so no way of holding the phone is special.
 */
export function tiltFrom(neutral, up) {
  const [nx, ny, nz] = neutral
  const side = Math.hypot(ny, nz)
  if (side < 1e-3) return { x: 0, y: 0 }
  const dot = nx * up[0] + ny * up[1] + nz * up[2]
  const right = (up[0] - nx * dot) / side            // along screen right, flattened onto the sphere
  const away = (up[2] * ny - up[1] * nz) / side      // along (screen right × neutral)
  const len = Math.hypot(right, away)
  if (len < 1e-6) return { x: 0, y: 0 }
  const k = Math.atan2(len, dot) / len
  return { x: -right * k, y: -away * k }
}
