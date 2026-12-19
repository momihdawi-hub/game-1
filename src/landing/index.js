// Landing: the glide path, the touch, the roll-out and the score. No three.js.
// Units: 1 = 10 cm, seconds, radians. See docs/v3/code.md.
import { createReplay, wrap } from './replay.js';
import { pickWords, tipFor } from './words.js';
export { createReplay } from './replay.js';

const DEG = Math.PI / 180;

// Score. Each part is full up to the first number and zero from the second.
export const SCORE = {
  soft:   { points: 40, full: 0.8, zero: 4.0 },            // units/s of sink at the touch
  angle:  { points: 30, full: 4 * DEG, zero: 35 * DEG },   // nose against the runway line
  centre: { points: 20, full: 0.3, zero: 2.4 },            // units from the middle line
  calm:   { points: 10, full: 2, zero: 8 },                // stick travel in the last CALM_TIME, 1 = half the stick's range
  bounce: 6,        // points of softness lost per bounce; a third bounce loses all of them
  bump: 5,          // points of calm lost per bump
  overrun: 20,      // points lost for rolling off an end or a side
  crashMax: 20, three: 85, two: 60,
};
export const CRASH = { sink: 5.2, roll: 45 * DEG, nose: -35 * DEG };   // units/s, rad; worse than this is a crash
const CALM_TIME = 3;        // s before the touch that count for calm

const MARGIN = 0.4;         // units outside the painted runway that still count
const SAME_LEVEL = 1.5;     // units of height between the touch and the runway
const STOP_SPEED = 2;       // units/s: slower than this is stopped
const MAX_ROLL = 8;         // s, the result comes by then whatever happens
const LIFT = 0.25;          // units above the resting height that count as off the ground
const AWAY_HEIGHT = 2.5, AWAY_TIME = 2.5;   // units, s: more than a bounce, the player is flying again
// A heavy touch hops. Only for show: the game draws the plane `hop` units higher, the flight never leaves the ground.
const HOP = { sink: 2.5, twice: 3.4, share: 0.5, again: 0.6, fall: 10 };   // units/s, units/s, part of the sink, part of the first hop, units/s2
const FAST_TOUCH = 10;      // units/s, only chooses the tip after an overrun

// Glide path
const SLOPE = Math.tan(12 * DEG);
const ROUND_OUT = 6;        // units before the aim point where the path starts to flatten
const AIM = 0.25;           // aim point: this part of the length past the near end
const GATES = [7, 12, 18, 25, 33];                    // units before the aim point
const gateRadius = (d) => 1.5 + 0.05 * d;             // units

// When the guide shows: easy to keep, a little harder to get
const ON  = { near: 4, far: 38, angle: 50 * DEG, side: 4, spread: 0.5, above: 8 };
const OFF = { near: -Infinity, far: 45, angle: 75 * DEG, side: 6, spread: 0.7, above: 12 };
const TOO_FAST = 11.5;      // units/s
const FLARE = { sink: 0.9, time: 0.9 };   // units/s, s before the wheels would touch
const HINT_MIN = 0.7;       // s a hint stays up
const HINT_WAIT = 0.2;      // s a new hint must hold before it shows
const KEEP = 0.75;          // limits shrink to this while their hint is up, so it does not flicker
const FLIP = 0.4;           // how clearly the other end must suit before the guide turns round

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const part = (p, v) => Math.round(p.points * clamp((p.zero - v) / (p.zero - p.full), 0, 1));

/** Wanted height of the wheels, `d` units before the aim point. */
export const glideHeight = (d) => (d <= 0 ? 0 : d < ROUND_OUT ? SLOPE * d * d / (2 * ROUND_OUT) : SLOPE * (d - ROUND_OUT / 2));

/** Pure score. sink units/s, angle rad, across units, wobble = stick travel. */
export function scoreLanding({ sink, angle, across, wobble = 0, bounces = 0, bumps = 0, overrun = null, crash = null }) {
  const r = {
    soft: bounces > 2 ? 0 : Math.max(0, part(SCORE.soft, sink) - SCORE.bounce * bounces),
    angle: part(SCORE.angle, Math.abs(angle)),
    centre: part(SCORE.centre, Math.abs(across)),
    calm: Math.max(0, part(SCORE.calm, wobble) - SCORE.bump * bumps),
    penalty: overrun ? SCORE.overrun : 0,
  };
  r.total = Math.max(0, r.soft + r.angle + r.centre + r.calm - r.penalty);
  if (crash) r.total = Math.min(r.total, SCORE.crashMax);
  r.stars = crash ? 0 : r.total >= SCORE.three ? 3 : r.total >= SCORE.two ? 2 : 1;
  return r;
}

/**
 * options.random: for the words. options.gear: height of s.y above the floor when standing (units).
 * options.blocked(a, b): true if a wall stands between two points; rings behind it are left out.
 */
export function createLanding(runway, { random = Math.random, gear = 0.5, blocked = null } = {}) {
  const half = runway.length / 2, aimU = half - runway.length * AIM;
  const tape = createReplay(CALM_TIME);
  let clock, phase, dir, active, hint, hintAt, wanted, wantedAt, try_, pending, result, bumps, seen;
  const gates = { 1: null, '-1': null };

  function reset() {
    clock = 0; phase = 'fly'; dir = 0; active = false;
    hint = wanted = null; hintAt = wantedAt = -Infinity;
    try_ = pending = result = null; bumps = []; seen = new WeakSet();
    tape.clear();
  }
  reset();

  // Position seen from the runway's middle when landing in direction `d` (1 or -1).
  const headingOf = (d) => wrap(runway.heading + (d < 0 ? Math.PI : 0));
  function local(p, d) {
    const h = headingOf(d), x = p.x - runway.x, z = p.z - runway.z;
    return { along: -x * Math.sin(h) - z * Math.cos(h), across: x * Math.cos(h) - z * Math.sin(h) };
  }
  const outside = (p) => {
    const q = local(p, 1);
    return Math.abs(q.along) > half + MARGIN ? 'end' : Math.abs(q.across) > runway.width / 2 + MARGIN ? 'side' : null;
  };

  function chooseEnd(s) {
    const suits = clamp(-local(s, 1).along / runway.length, -1, 1) + Math.cos(s.heading - runway.heading);
    if (!dir || suits * dir < -FLIP) dir = suits >= 0 ? 1 : -1;
  }

  function gatesFor(d) {
    if (gates[d]) return gates[d];
    const h = headingOf(d), list = [];
    const point = (dist) => ({
      x: runway.x + Math.sin(h) * (aimU + dist), z: runway.z + Math.cos(h) * (aimU + dist),
      y: runway.y + gear + glideHeight(dist),
    });
    let from = point(0);
    for (const dist of GATES) {
      const p = point(dist);
      if (blocked && blocked(from, p)) break;
      list.push({ ...p, heading: h, distance: dist, radius: gateRadius(dist) });
      from = p;
    }
    return (gates[d] = list);
  }

  // `k` is below 1 for the hint already showing, so leaving it takes more than entering it did.
  function wantHint(s, g) {
    const d = g.distance, high = g.height - g.wanted, off = Math.abs(g.angle), side = Math.abs(g.across);
    const k = (id) => (hint === id ? KEEP : 1);
    if ((d < 4 && (off > 40 * DEG * k('go-around') || g.height > 5 * k('go-around')))
      || (d < -0.45 * runway.length && g.height > 0.8 * k('go-around'))) return 'go-around';
    if (d < 10 && s.speed > TOO_FAST * (hint === 'too-fast' ? 0.93 : 1)) return 'too-fast';
    if (d < 9 && -s.vy > FLARE.sink * k('flare') && g.height < -s.vy * FLARE.time / k('flare')) return 'flare';
    if (off > 15 * DEG * k('line-up') || side > (1.2 + 0.12 * Math.max(0, d)) * k('line-up')) return 'line-up';
    if (high > (0.9 + 0.14 * Math.max(0, d)) * k('too-high')) return 'too-high';
    if (d > ROUND_OUT / 2 && -high > (0.6 + 0.08 * d) * k('too-low')) return 'too-low';
    if (d >= 10 && d < 30 && s.speed > TOO_FAST * (hint === 'slow-down' ? 0.93 : 1)) return 'slow-down';
    return 'good';
  }
  function showHint(next) {
    if (next !== wanted) { wanted = next; wantedAt = clock; }
    const settled = clock - wantedAt >= HINT_WAIT || hint === null || next === 'flare';
    if (next !== hint && settled && clock - hintAt >= HINT_MIN) { hint = next; hintAt = clock; }
    return hint;
  }

  function guide(s) {
    chooseEnd(s);
    const q = local(s, dir), rings = gatesFor(dir);
    const g = {
      active: false, distance: -aimU - q.along, across: q.across, height: s.y - gear - runway.y, wanted: 0,
      angle: wrap(s.heading - headingOf(dir)), hint: null, heading: headingOf(dir), gates: [], next: 0,
    };
    g.wanted = glideHeight(g.distance);
    const lim = active ? OFF : ON, d = Math.max(0, g.distance);
    const far = rings.length < GATES.length ? Math.min(lim.far, (rings.at(-1)?.distance ?? 0) + 8) : lim.far;
    active = phase === 'fly' && s.mode === 'air' && g.distance > Math.max(lim.near, -aimU - half - 1)
      && g.distance < far && Math.abs(g.angle) < lim.angle && Math.abs(g.across) < lim.side + lim.spread * d
      && g.height > -1.5 && g.height - g.wanted < lim.above;
    g.active = active;
    g.hint = showHint(active ? wantHint(s, g) : null);
    if (active) { g.gates = rings; g.next = rings.filter((r) => r.distance < g.distance).length - 1; }
    return g;
  }

  // Bumps in the last seconds and during the roll-out cost calm. A bump right on the runway, with no
  // touch, is a wing or the nose hitting it. Safe to see the same event twice.
  function bump(event, s) {
    if (event?.type !== 'bump' || seen.has(event)) return;
    seen.add(event); bumps.push(clock);
    if (phase !== 'fly' || s?.mode !== 'air' || outside(s) || Math.abs(s.y - gear - runway.y) > LIFT) return;
    start(s, { sink: -s.vy, speed: s.speed });
    try_.crash = s.pitch < CRASH.nose ? 'nose' : 'wing';
    finish();
  }

  function start(s, { sink, speed, x = s.x, z = s.z }) {
    const d = Math.abs(wrap(s.heading - runway.heading)) <= Math.PI / 2 ? 1 : -1;
    dir = d;
    try_ = {
      at: clock, sink, angle: wrap(s.heading - headingOf(d)), across: local({ x, z }, d).across, wobble: wobble(),
      fast: speed > FAST_TOUCH, bounces: sink > HOP.twice ? 2 : sink > HOP.sink ? 1 : 0, overrun: null, crash: null,
      rest: s.y, air: 0, roll: 0, hopped: false,
    };
  }
  function hop() {
    if (phase !== 'roll' && phase !== 'done' || !try_ || try_.crash || try_.sink <= HOP.sink) return 0;
    let t = clock - try_.at, v = try_.sink * HOP.share;
    for (let i = try_.sink > HOP.twice ? 2 : 1; i; i--, v *= HOP.again) {
      const long = 2 * v / HOP.fall;
      if (t < long) return v * t - HOP.fall * t * t / 2;
      t -= long;
    }
    return 0;
  }

  function wobble() {
    const a = {}, b = {}, n = Math.round(tape.duration * 30);
    let sum = 0;
    if (n) tape.sample(0, a);
    for (let i = 1; i <= n; i++) {
      tape.sample(i / 30, b);
      sum += Math.abs(b.aileron - a.aileron) + Math.abs(b.elevator - a.elevator);
      a.aileron = b.aileron; a.elevator = b.elevator;
    }
    return sum;
  }

  function build(final) {
    const t = try_;
    const facts = { ...t, bumps: bumps.filter((at) => at >= t.at - CALM_TIME).length };
    const score = scoreLanding(facts);
    const outcome = !final ? 'touch' : t.crash ? 'crash' : t.overrun ? (t.overrun === 'side' ? 'side' : 'overrun')
      : t.bounces && score.stars < 3 ? 'bounce' : ['', 'rough', 'good', 'perfect'][score.stars];
    return {
      onRunway: true, final, ...score, crash: !!t.crash, bounces: t.bounces, overrun: t.overrun, outcome,
      words: pickWords(outcome, random),
      tip: final ? tipFor({ ...facts, ...score, across: t.across, onRunway: true }) : '',
      sink: t.sink, degrees: t.angle / DEG, across: t.across,
    };
  }
  function finish() { pending = result = build(true); phase = 'done'; return result; }

  function touch(event, s) {
    if (phase === 'done') return result;
    const p = { x: event.x ?? s.x, z: event.z ?? s.z }, sink = event.sink ?? -s.vy;
    if (!try_ && (outside(p) || Math.abs((event.y ?? s.y) - runway.y) > SAME_LEVEL)) {
      return {
        onRunway: false, final: true, soft: 0, angle: 0, centre: 0, calm: 0, penalty: 0, total: 0, stars: 0, crash: false,
        bounces: 0, overrun: null, outcome: 'missed', words: pickWords('missed', random), tip: tipFor({ onRunway: false }),
      };
    }
    if (!try_) start(s, { sink, speed: event.speed ?? s.speed, ...p });
    else {
      if (try_.hopped) try_.bounces++;
      try_.sink = Math.max(try_.sink, sink);
      Object.assign(try_, { air: 0, hopped: false });
      try_.overrun = outside(p);
    }
    phase = 'roll';
    try_.crash = sink > CRASH.sink ? 'sink' : Math.abs(wrap(s.roll || 0)) > CRASH.roll ? 'wing' : s.pitch < CRASH.nose ? 'nose' : null;
    return try_.crash || try_.overrun ? finish() : build(false);
  }

  /** Every frame, also in flight. Returns the final result once, otherwise null. */
  function update(s, dt) {
    clock += dt;
    for (const e of s.events || []) bump(e, s);
    while (bumps.length && phase === 'fly' && bumps[0] < clock - CALM_TIME) bumps.shift();
    if (phase === 'fly') tape.push(s, dt);
    if (phase === 'roll') {
      const t = try_, up = s.y - t.rest, out = outside(s);
      if (s.mode === 'air' || up > LIFT) { t.air += dt; t.hopped = true; } else { t.air = 0; t.roll += dt; }
      const flying = t.air > 0 && (up > AWAY_HEIGHT || t.air > AWAY_TIME || (out && s.vy > 0.5));
      if (flying) { phase = 'fly'; try_ = null; tape.clear(); }                       // went round again: no result
      else if (out) { t.overrun = out; finish(); }
      else if (!t.air && (s.speed < STOP_SPEED || s.mode === 'stopped' || t.roll > MAX_ROLL)) finish();
    }
    const r = pending; pending = null;
    return r;
  }

  return { update, guide, touch, bump, reset, get hop() { return hop(); }, get phase() { return phase; }, get result() { return result; } };
}
