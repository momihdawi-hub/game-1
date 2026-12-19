// Missions: jobs in order, the way to the next one, the clock and the stars. No three.js, no page.
// Units: 1 = 10 cm, seconds, radians. See docs/v3/code.md.
import { EVENTS, reach } from './steps.js';
import { createRoute } from './route.js';
export { createProgress, PLANE_STARS } from './progress.js';

const HURRY = 10;                       // s of warning before a star's time runs out
const JUMP = 10;                        // units in one frame: the plane was put somewhere else, it did not fly there
const GEAR = 0.5;                       // height of the plane's middle when it stands
const MARGIN = 0.4, SAME_LEVEL = 1.5;   // units around and above a runway that still count, as in landing
const AGAIN = 3;                        // s before the same wrong runway is mentioned again

/** Stars of a finished mission. Time never fails it. */
export function missionStars(def, time, landingStars) {
  const gold = def.gold ?? Infinity, silver = Math.max(gold, def.silver ?? Infinity);
  return time <= gold && landingStars >= 2 ? 3 : time <= silver && landingStars >= 1 ? 2 : 1;
}

function runwayAt(world, s) {
  return Object.values(world.runways).find((r) => {
    const x = s.x - r.x, z = s.z - r.z, sin = Math.sin(r.heading), cos = Math.cos(r.heading);
    return Math.abs(x * sin + z * cos) <= r.length / 2 + MARGIN && Math.abs(x * cos - z * sin) <= r.width / 2 + MARGIN
      && Math.abs(s.y - GEAR - r.y) <= SAME_LEVEL;
  });
}

export function createMission(def, world) {
  // A step or runway that does not exist is left out and listed in `problems`: better a short mission than a stuck one.
  const problems = [], route = createRoute(world);
  const spots = (def.steps || []).map((id) => world.spots[id] || void problems.push(`no spot ${id}`)).filter(Boolean);
  const end = world.runways[def.end] || world.runways[def.start] || Object.values(world.runways)[0];
  if (!world.runways[def.end]) problems.push(`no runway ${def.end}`);
  const targets = [...spots, ...(end ? [{ ...end, kind: 'runway' }] : [])];
  const steps = spots.map((q) => ({ id: q.id, spot: q, kind: q.kind, done: false }));
  const cargo = { water: false, parcel: false };
  let step, time, state, last, lastMode, told, result;

  function reset() {
    step = 0; time = 0; state = 'wait'; last = lastMode = result = null; told = {};
    for (const q of steps) q.done = false;
    cargo.water = cargo.parcel = false;
    route.clear();
  }
  reset();

  const behindWall = (p, q) => !!world.sweep && world.room?.(p) !== q.room && world.sweep(p, q, 0)?.name === 'wall';

  function jobs(a, b, events) {
    for (let t = 0; step < steps.length; step++) {
      const { spot: q, kind } = steps[step];
      t = reach(q, a, b, t);
      if (t === null) return;
      if (behindWall({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }, q)) return;
      steps[step].done = true;
      if (kind === 'water') cargo.water = true;          // one scoop is enough for every fire that follows
      if (kind === 'parcel') cargo.parcel = true;
      if (kind === 'pad') cargo.parcel = false;
      const at = { x: q.x, y: q.y, z: q.z, spot: q.id };
      events.push({ type: EVENTS[kind] || 'ring', ...at }, { type: 'step', ...at, kind, done: step + 1, of: steps.length });
      if (step + 1 === steps.length) events.push({ type: 'complete', ...at });
    }
  }

  function wrongRunway(s, events) {
    const r = runwayAt(world, s), early = r?.id === end?.id;
    if (!r || (early && step === steps.length) || time - (told[r.id] ?? -Infinity) < AGAIN) return;
    told[r.id] = time;
    events.push({ type: 'wrong-runway', x: r.x, y: r.y, z: r.z, id: r.id, early });   // early: right place, jobs left
  }

  function update(dt, s) {
    const events = [], p = { x: s.x, y: s.y, z: s.z };
    if (state === 'wait' && s.mode === 'air') state = 'fly';
    if (state === 'fly') {
      const before = time; time += Math.min(Math.max(dt, 0) || 0, 0.25);                // a pause is not the player's fault
      const jumped = !last || Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) > JUMP;
      jobs(jumped ? p : last, p, events);
      if (lastMode === 'air' && (s.mode === 'ground' || s.mode === 'stopped')) wrongRunway(s, events);
      for (const [stars, limit] of [[3, def.gold], [2, def.silver]])
        if (limit > HURRY && before < limit - HURRY && time >= limit - HURRY) events.push({ type: 'hurry', ...p, stars, left: HURRY });
    }
    last = p; lastMode = s.mode;
    return events;
  }

  /** Give it every final landing result. `finished` is false after a crash or with jobs left: fly on, the clock runs. */
  function finish(landing) {
    if (result) return result;
    const why = step < steps.length ? 'jobs' : !landing?.onRunway ? 'missed' : landing.crash ? 'crash' : landing.final === false ? 'rolling' : null;
    const t = Math.round(time * 100) / 100, total = landing?.total ?? 0;
    const stars = why ? 0 : missionStars(def, t, landing.stars);
    const r = { id: def.id, finished: !why, why, stars, time: t, landing, coins: 0, best: { time: t, stars, total }, isBest: false, unlocked: [] };
    if (!why) { state = 'done'; result = r; }
    return r;
  }

  /** Where the mission stands, as plain data, for "Land again". */
  const snapshot = () => ({ step, time, cargo: { ...cargo } });
  /** Back to a snapshot and flying, also after the end. The next finish() gives a new result. */
  function restore(snap) {
    if (!snap) return false;
    ({ step, time } = snap); state = 'fly'; result = last = lastMode = null; told = {};
    steps.forEach((q, i) => { q.done = i < step; });
    Object.assign(cargo, snap.cargo);
    route.clear();
    return true;
  }

  const target = () => (state === 'done' ? null : targets[step] || null);
  return {
    def, steps, cargo, problems, update, finish, reset, snapshot, restore, target,
    route: (s) => { const q = target(); return q ? route.to(q, s) : []; },
    get step() { return step; }, get time() { return time; }, get state() { return state; },
  };
}
