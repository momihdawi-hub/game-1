// What the player can and cannot see of the plane, and the home from above. Pure, metres, map's world.
// viewer: {x, y, z, f} as the AR engine gives it, f = the direction the phone looks; or {x, y, z, heading}.
import { wrap } from './pilot.js';

const WING = 0.11;       // m from the middle of the plane, where the wing tips are looked for
export const headingOf = (v) => v.heading ?? Math.atan2(-v.f.x, -v.f.z);

/**
 * hidden: no part of the plane is in sight. part: 0 all in sight … 1 hidden. by: what is in the way. distance: straight, m.
 * turn: how far to turn to face it, right is positive. up: its angle above the eye. inView: in the picture (half size as angles).
 * door: where its sound comes out, if it is hidden and a doorway is nearer than the wall; way: m through that doorway.
 */
export function sight(room, plane, viewer, half = { w: 0.38, h: 0.48 }) {
  const eye = room.toGame(viewer), dx = plane.x - viewer.x, dy = plane.y - viewer.y, dz = plane.z - viewer.z, level = Math.hypot(dx, dz);
  const cos = Math.cos(plane.heading) * WING, sin = -Math.sin(plane.heading) * WING;
  const hits = [0, 1, -1].map((k) => room.sweep(eye, room.toGame({ x: plane.x + cos * k, y: plane.y, z: plane.z + sin * k }), 0)), n = hits.filter(Boolean).length;
  const turn = wrap(headingOf(viewer) - Math.atan2(-dx, -dz)), up = Math.atan2(dy, level), distance = Math.hypot(level, dy), hidden = n === 3;
  const pitch = viewer.f ? Math.atan2(viewer.f.y, Math.hypot(viewer.f.x, viewer.f.z)) : 0;
  let door = null, way = distance;
  if (hidden) for (const d of room.plan().doors) {
    const a = Math.hypot(d.x - viewer.x, d.z - viewer.z), b = Math.hypot(d.x - plane.x, d.z - plane.z);
    const through = d.ux !== undefined && ((viewer.x - d.x) * -d.uz + (viewer.z - d.z) * d.ux) * ((plane.x - d.x) * -d.uz + (plane.z - d.z) * d.ux) < 0;
    if (through && (!door || a + b < way)) { door = { x: d.x, z: d.z }; way = a + b; }
  }
  return { hidden, part: n / 3, by: hidden ? hits[0].name : null, distance, turn, up, inView: !hidden && Math.abs(turn) < half.w && Math.abs(up - pitch) < half.h, door, way };
}

/** Everything a small map or a second picture needs. x right, z down on paper; heading 0 points up, growing to the left. */
export function map(room, { plane, path = [], runway = null }, viewer = null) {
  const p = room.plan(), all = [...p.walls.flatMap((w) => [{ x: w.x0, z: w.z0 }, { x: w.x1, z: w.z1 }]), ...[...p.boxes, ...p.rooms].flatMap((b) => b.corners), ...path, plane, ...(runway?.corners || []), ...(viewer ? [viewer] : [])];
  const x = all.map((q) => q.x), z = all.map((q) => q.z);
  return {
    bounds: { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) },
    walls: p.walls, doors: p.doors, rooms: p.rooms, boxes: p.boxes, path: path.map(({ x, z }) => ({ x, z })), runway,
    plane: { x: plane.x, z: plane.z, y: plane.y, heading: plane.heading, room: plane.room, hidden: viewer ? sight(room, plane, viewer).hidden : null },
    viewer: viewer && { x: viewer.x, z: viewer.z, heading: headingOf(viewer) },
  };
}
