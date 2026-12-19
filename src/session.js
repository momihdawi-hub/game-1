// One try at one mission: flight, landing and jobs together. No three.js, no page, so the robot can play it too.
import { newFlight, stepFlight, takeOff, lift } from './flight/index.js';
import { createLanding, createReplay } from './landing/index.js';
import { createMission } from './missions/index.js';

const REST = 0.9;          // s a plane may stand somewhere before it starts again by itself
const copy = (s) => ({ ...structuredClone({ ...s, events: [] }) });

export function createSession(def, world, { plane = def.plane, random = Math.random } = {}) {
  const start = world.runways[def.start], end = world.runways[def.end] || start;
  const mission = createMission(def, world), replay = createReplay();
  const landing = createLanding(end, { random, blocked: (a, b) => !!world.sweep(a, b, 1) });
  let s = newFlight(plane, start), still = { x: s.x, y: s.y, z: s.z, t: 0 }, safe = null, rest = 0, saved = null, guide = null, over = null, lifts = 0;

  // The plane stands or rolls where it should not stay: send it up again, higher each time that did not help.
  function again() {
    rest = 0; lifts++;
    takeOff(s);
    landing.reset();
  }

  const clear = (p) => [[2, 0, 0], [-2, 0, 0], [0, 0, 2], [0, 0, -2], [0, 2, 0]].every(([x, y, z]) => !world.sweep(p, { x: p.x + x, y: p.y + y, z: p.z + z }, 1));
  // Wedged, whatever the mode: back to the last place with air all round, flying.
  function watch(dt) {
    if (s.mode === 'air' && clear(s)) safe = { x: s.x, y: s.y, z: s.z, heading: s.heading };
    if (over || s.mode === 'parked' || landing.phase === 'roll' || Math.hypot(s.x - still.x, s.y - still.y, s.z - still.z) > 1.5) { still = { x: s.x, y: s.y, z: s.z, t: 0 }; return; }
    still.t += dt;
    if (still.t < 1.6) return;
    Object.assign(s, safe || { x: start.x, y: start.y + 8, z: start.z, heading: start.heading }); lift(s, 0); landing.reset();
    still = { x: s.x, y: s.y, z: s.z, t: 0 }; rest = 0;
  }

  /** Moves everything by dt. Returns what happened: flight, mission and landing events in one list. */
  function update(dt, input) {
    const out = [];
    stepFlight(s, input, dt, world);
    const events = s.events.splice(0);
    for (const e of events) {
      out.push(e);
      if (e.type !== 'touch' || over) continue;
      const r = landing.touch(e, s);
      if (!r.onRunway) out.push({ type: 'missed', result: r });
    }
    s.events = events; const result = landing.update(s, dt); s.events = [];      // landing reads the bumps of this frame
    out.push(...mission.update(dt, s));
    if (result && !over) {
      const r = mission.finish(result);
      if (r.finished || r.why === 'crash') { over = r; out.push({ type: 'over', result: r }); }
      else out.push({ type: 'not-yet', why: r.why, result: r });
    }
    if (!over && s.mode === 'air' && landing.phase === 'done') landing.reset();       // an early landing is over, the next one counts
    const ready = mission.target()?.kind === 'runway' && !over;
    guide = ready ? landing.guide(s) : null;
    if (guide?.active && !saved && s.mode === 'air') saved = { s: copy(s), mission: mission.snapshot?.() };
    if (s.mode === 'air') { rest = 0; if (s.speed > 6 && s.modeTime > 3) lifts = 0; }
    else if ((s.mode === 'ground' || s.mode === 'stopped') && !over && landing.phase !== 'roll') { rest += dt; if (rest > REST || s.mode === 'stopped') again(); }
    else if (s.mode === 'stopped' && !over) { rest += dt; if (rest > REST) again(); }
    watch(dt);
    if (!over || s.speed > 0.5) replay.push(s, dt);
    return out;
  }

  return {
    def, mission, landing, replay, start, end, update,
    go() { takeOff(s); },
    /** Only the final approach again, from the moment the landing guide first came on. */
    canLandAgain: () => !!(saved && saved.mission && mission.restore),
    landAgain() { if (!saved) return false; s = copy(saved.s); mission.restore(saved.mission); landing.reset(); replay.clear(); over = null; rest = lifts = 0; return true; },
    get s() { return s; }, get guide() { return guide; }, get over() { return over; },
  };
}
