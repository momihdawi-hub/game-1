import test from 'node:test'
import assert from 'node:assert/strict'
import { RIM, DEAD, TILT_FULL, reach, curve, shape, follow, smooth, upVector, toScreen, levelSides, tiltFrom } from '../src/input/shape.js'
import { createInput } from '../src/input/index.js'

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`)
const rad = d => d * Math.PI / 180

test('loads without a page', () => assert.equal(typeof createInput, 'function'))

test('curve: dead zone, never falls, soft first, full at the rim', () => {
  assert.equal(curve(0), 0)
  assert.equal(curve(DEAD), 0)
  let last = 0
  for (let t = DEAD; t <= 1; t += 0.01) { assert.ok(curve(t) >= last); last = curve(t) }
  assert.equal(curve(1), 1)
  assert.equal(curve(3), 1)
  assert.ok(curve(0.3) < 0.2)
})

test('shape: same in all directions, full length 1, and up stays up', () => {
  for (let d = 0; d < 360; d += 7) {
    const x = 40 * Math.cos(rad(d)), y = 40 * Math.sin(rad(d)), a = shape(x, y)
    const b = shape(-x, y), c = shape(x, -y)
    near(b.x, -a.x); near(b.y, a.y); near(c.x, a.x); near(c.y, -a.y)
    const far = shape(x * 9, y * 9)
    near(Math.hypot(far.x, far.y), 1)
  }
  near(shape(0, RIM).y, 1)
  near(shape(RIM, 0).x, 1)
  assert.deepEqual(shape(2, 2), { x: 0, y: 0 })
})

test('shape: an imperfect sideways drag mostly turns', () => {
  const a = shape(RIM * Math.cos(rad(10)), RIM * Math.sin(rad(10)))
  assert.ok(a.y > 0 && a.y < 0.11 && a.x > 0.99)
})

test('rim follows the thumb, so turning back answers at once', () => {
  const base = { x: 100, y: 100 }
  assert.equal(follow(base, { x: 150, y: 100 }), base)
  const moved = follow(base, { x: 300, y: 100 })
  near(moved.x, 300 - RIM); near(moved.y, 100)
  assert.ok(shape(290 - moved.x, 0).x < 0.85)
  assert.ok(shape(300 - 2 * RIM - moved.x, 0).x <= -0.99)
})

test('smoothing: the same at 30 and 120 Hz, and reaches zero', () => {
  const run = (hz, time) => { let v = 1; for (let i = 0; i < Math.round(time * hz); i++) v = smooth(v, 0, 1 / hz, 0.05); return v }
  near(run(30, 0.1), run(120, 0.1), 1e-9)
  assert.equal(run(120, 0.5), 0)
  assert.equal(smooth(0.4, 1, 0, 0.05), 0.4)
  assert.equal(smooth(0.4, 1, NaN, 0.05), 0.4)
})

test('sensitivity changes travel and survives bad values', () => {
  assert.equal(reach(1), 1)
  assert.ok(reach(0.5) > 1 && reach(1.5) < 1)
  assert.equal(reach(99), reach(1.5))
  assert.equal(reach(undefined), 1)
})

// A phone in the hand: lean 0 is vertical, 90 flat; roll > 0 is right side down, in the plane of the glass.
// Gives gravity in phone axes for a screen turned by `angle`.
function hold(angle, lean, roll) {
  const l = rad(lean), r = rad(roll), a = rad(-angle)
  const sx = -Math.sin(r) * Math.cos(l), sy = Math.cos(r) * Math.cos(l)
  return [sx * Math.cos(a) - sy * Math.sin(a), sx * Math.sin(a) + sy * Math.cos(a), Math.sin(l)]
}
// ... and as the angles a browser reports.
function angles([x, y, z]) {
  let b = Math.asin(Math.max(-1, Math.min(1, y))), g = Math.atan2(-x, z)
  if (Math.abs(g) > Math.PI / 2) { b = (b < 0 ? -Math.PI : Math.PI) - b; g -= Math.sign(g) * Math.PI }
  return [b * 180 / Math.PI, g * 180 / Math.PI]
}

test('tilt: right is right and back is climb, for every screen rotation', () => {
  for (const angle of [0, 90, 270, -90]) for (const lean of [0, 20, 45, 70]) {
    const at = (l, r) => toScreen(upVector(...angles(hold(angle, l, r))), angle)
    const still = at(lean, 0)
    near(still[0], 0); near(still[1], Math.cos(rad(lean)))
    const right = tiltFrom(still, at(lean, 15)), left = tiltFrom(still, at(lean, -15))
    assert.ok(right.x > 0.08 && Math.abs(right.y) < 0.03, `${angle} ${lean}`)
    near(left.x, -right.x); near(left.y, right.y)
    near(tiltFrom(still, at(lean - 10, 0)).y, rad(10))
    near(tiltFrom(still, at(lean + 10, 0)).y, -rad(10))
  }
})

test('tilt: no jump around vertical, where raw angles jump', () => {
  for (const angle of [0, 90, 270]) {
    const still = toScreen(hold(angle, 0, 0), angle)
    let last = null, most = 0
    for (let lean = -12; lean <= 12; lean += 0.25) {
      const raw = angles(hold(angle, lean, 4)), t = tiltFrom(still, toScreen(upVector(...raw), angle))
      if (last) {
        assert.ok(Math.hypot(t.x - last.t.x, t.y - last.t.y) < 0.006)
        most = Math.max(most, Math.abs(raw[0] - last.raw[0]), Math.abs(raw[1] - last.raw[1]))
      }
      last = { t, raw }
    }
    assert.ok(most > 10, 'the raw angles should have jumped')
  }
})

test('tilt: turning the screen keeps the lean and forgets the side', () => {
  const n = levelSides(toScreen(hold(0, 40, 12), 0))
  assert.equal(n[0], 0)
  const t = tiltFrom(n, toScreen(hold(90, 40, 0), 90))
  assert.ok(Math.hypot(t.x, t.y) < 0.03)
  assert.equal(levelSides([1, 0, 0]), null)
  assert.deepEqual(tiltFrom([1, 0, 0], [0, 1, 0]), { x: 0, y: 0 })
  assert.ok(TILT_FULL * reach(0.5) < rad(35))
})
