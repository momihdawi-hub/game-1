// Small things to do in a real home, one at a time. Pure; metres of the map.
const LAPS = 3, NEAR = 1.6, TURN = 2 * Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** done: {id: 1} from earlier flights. pads: names the plane can land on (flight.places()). */
export function createGoals({ room, pads = [], done = {}, home = null }) {
  const boxes = room.things.filter((t) => t.kind === 'box'), has = (n) => boxes.find((t) => t.name === n);
  const list = [], land = (n) => pads.includes(n) && list.push({ id: `land-${n}`, words: `Land on the ${n}`, icon: 'runway', name: n });
  land('bed'); land('table');
  const door = room.plan().doors.some((d) => d.ux !== undefined);
  if (door) list.push({ id: 'door', words: 'Out the door and back', icon: 'room' });
  const pole = has('lamp') || has('table') || has('chair') || null;
  if (pole) list.push({ id: `laps-${pole.name}`, words: `3 laps of the ${pole.name}`, icon: 'retry', pole });
  let left = list.filter((g) => !done[g.id]), side = null, out = false, at = null, sum = 0;
  if (!left.length) left = [...list];                      // all done once: play them again
  const doors = () => room.plan().doors.filter((d) => d.ux !== undefined);
  function passed(p) {                                     // through a doorway since the last call?
    const was = side; side = p; if (!was) return false;
    return doors().some((d) => { const s = (q) => (q.x - d.x) * -d.uz + (q.z - d.z) * d.ux, a = s(was), b = s(p), k = a / (a - b || 1), x = was.x + (p.x - was.x) * k, z = was.z + (p.z - was.z) * k; return a * b < 0 && Math.abs((x - d.x) * d.ux + (z - d.z) * d.uz) < d.w / 2 + 0.1; });
  }
  const finish = (g) => { left = left.filter((q) => q !== g); sum = 0; at = null; return g; };
  return {
    list, get now() { return left[0] || null; }, get count() { return list.length - left.length; },
    skip() { if (left.length > 1) left.push(left.shift()); sum = 0; at = null; },
    /** How far the current goal is: '1 of 3', or ''. */
    get progress() { const g = left[0]; return !g ? '' : g.pole ? `${Math.min(LAPS, Math.floor(Math.abs(sum) / TURN))} of ${LAPS}` : g.id === 'door' && out ? 'now back' : ''; },
    /** In the air: the finished goal or null. Any goal counts, not only the one shown; laps only while shown. */
    fly(p) {
      if (passed(p)) { out = !out; const g = left.find((q) => q.id === 'door'); if (!out && g) return finish(g); }
      const g = left[0]; if (!g?.pole) return null;
      const dx = p.x - g.pole.x, dz = p.z - g.pole.z, a = Math.atan2(dz, dx);
      if (Math.hypot(dx, dz) > NEAR + Math.max(g.pole.w, g.pole.d) / 2) { at = null; return null; }
      if (at !== null) { const step = wrap(a - at); sum = sum * step < 0 && Math.abs(step) > 0.02 ? sum * 0.9 + step : sum + step; } at = a;
      return Math.abs(sum) >= LAPS * TURN ? finish(g) : null;
    },
    landed(place, crash) { const g = !crash && left.find((q) => q.name === place); return g ? finish(g) : null; },
    restart() { side = null; out = false; at = null; },
  };
}
