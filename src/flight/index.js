// Arcade flight. Units: 1 = 10 cm, seconds, radians. No three.js, no page.
// s.x, s.y, s.z is the middle of a ball of radius 0.5: on a surface, y = surface + 0.5.
// A runway's x, z is its middle.

const deg = Math.PI / 180;
const STEP = 1 / 120;

// Speeds in units/s. turn = rad/s at full bank. climb, dive = nose angle at full stick.
// bankLag, noseLag = seconds to get about 2/3 of the way: the "weight" of the plane.
export const PLANES = {
  glider:      { radius: 0.5, min: 5,   cruise: 9,  boost: 13.5, max: 16, turn: 0.95, climb: 32 * deg, dive: 38 * deg, bank: 55 * deg, bankLag: 0.19, noseLag: 0.22 },
  firefighter: { radius: 0.5, min: 6.5, cruise: 12, boost: 18,   max: 21, turn: 1.18, climb: 35 * deg, dive: 42 * deg, bank: 58 * deg, bankLag: 0.15, noseLag: 0.18 },
  jet:         { radius: 0.5, min: 8,   cruise: 15, boost: 22.5, max: 26, turn: 1.36, climb: 40 * deg, dive: 45 * deg, bank: 62 * deg, bankLag: 0.11, noseLag: 0.14 },
};

const T = {
  stickLag: 0.045,       // s, takes the steps out of the thumb
  rudderShare: 0.3,      // part of the turn that answers the thumb before the bank arrives
  speedLag: 0.6,         // s
  boostIn: 0.3, boostOut: 0.5,   // s, use s.boost for the field of view
  hill: 5,               // units/s lost straight up or gained straight down
  slowSink: 9 * deg,     // how far the path falls below the nose at lowest speed
  slowNose: 3 * deg,     // how far the nose drops at lowest speed
  cushionHeight: 4, cushion: 0.85, flare: 4 * deg,  // units under the wheels, strength 0..1, nose angle it aims for
  rollTime: 1.2, rollMargin: 1,  // s, units from the runway's end to the waiting plane
  liftSpeed: 0.92,       // of cruise
  liftNose: 18 * deg, liftTime: 1.1,   // climbs by itself this long after leaving the ground
  brakeGround: 7, coastGround: 6,    // units/s2
  groundTurn: 0.9,       // rad/s
  wheelsRoll: 48 * deg,  // banked more than this, the wing hits first
  graze: 1.5,            // units/s into a wall that is only a slide
  stunBase: 0.14, stunHard: 0.22,      // s, so never over 0.36
  kick: 0.35, kickLag: 0.22,           // bounce: share of the hit speed, s
  skin: 0.01, stepUp: 0.35,            // units: gap kept to surfaces, height of a rug the wheels climb
  look: 9,               // units searched for a clear way out after a bump
  stuckTime: 0.5, stuckMove: 1.5,      // s, units: less movement than this and it turns to clear air
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (v, to, lag, dt) => to + (v - to) * Math.exp(-dt / lag);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const stick = (v) => (Number.isFinite(v) ? clamp(v, -1, 1) : 0);
const direction = (h, p) => ({ x: -Math.sin(h) * Math.cos(p), y: Math.sin(p), z: -Math.cos(h) * Math.cos(p) });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

export function newFlight(type, runway) {
  const plane = PLANES[type] ? type : 'firefighter';
  const h = runway.heading || 0, back = (runway.length || 16) / 2 - T.rollMargin;
  return {
    type: plane, mode: 'parked',
    x: runway.x + Math.sin(h) * back, y: (runway.y || 0) + PLANES[plane].radius + T.skin, z: runway.z + Math.cos(h) * back,
    vx: 0, vy: 0, vz: 0, speed: 0, heading: h, pitch: 0, roll: 0,
    throttle: 0, boost: 0, aileron: 0, elevator: 0, rudder: 0, time: 0, events: [],
    // For this module only.
    modeTime: 0, climbOut: 0, stun: 0, away: null, kick: { x: 0, y: 0, z: 0 }, quiet: 0,
    boostHeld: false, goAgain: false, anchor: null,
  };
}

function setMode(s, mode) { s.mode = mode; s.modeTime = 0; s.anchor = null; s.goAgain = false; }

export function takeOff(s) {
  if (s.mode === 'air' || s.mode === 'roll') return;
  s.stun = 0; s.away = null; s.kick = { x: 0, y: 0, z: 0 };
  setMode(s, 'roll');
}

// Puts a stuck plane back in the air. The caller picks a height that is clear.
export function lift(s, height = 4) {
  s.y += height; s.pitch = s.roll = 0; s.stun = 0; s.away = null; s.kick = { x: 0, y: 0, z: 0 };
  s.speed = PLANES[s.type].cruise * 0.8; s.climbOut = 0;
  setMode(s, 'air');
}

export function stepFlight(s, input, dt, world) {
  if (!(dt > 0)) return s;
  dt = Math.min(dt, 0.25);                       // after a pause, do not jump ahead
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-6));
  const order = { x: stick(input?.x), y: stick(input?.y), boost: !!input?.boost, brake: !!input?.brake };
  for (let i = 0; i < n; i++) step(s, order, dt / n, world);
  return s;
}

function step(s, input, dt, world) {
  const p = PLANES[s.type];
  s.time += dt; s.modeTime += dt; s.quiet = Math.max(0, s.quiet - dt);
  s.aileron = ease(s.aileron, input.x, T.stickLag, dt);
  s.elevator = ease(s.elevator, input.y, T.stickLag, dt);
  s.rudder = s.aileron * 0.6;
  const boosting = input.boost && s.mode !== 'parked' && s.mode !== 'stopped';
  s.boost = ease(s.boost, boosting ? 1 : 0, boosting ? T.boostIn : T.boostOut, dt);
  if (s.mode === 'parked') s.vx = s.vy = s.vz = 0;
  else if (s.mode === 'air') fly(s, input, dt, world, p);
  else drive(s, input, dt, world, p);
  const power = { parked: 0.1, stopped: 0.05, ground: 0.15, roll: 0.9 }[s.mode] ?? (input.brake && !input.boost ? 0.3 : 0.6);
  s.throttle = ease(s.throttle, mix(power, 1, s.boost), 0.25, dt);
  s.boostHeld = input.boost;
}

// ---------- in the air ----------

function fly(s, input, dt, world, p) {
  s.stun = Math.max(0, s.stun - dt);
  s.climbOut = Math.max(0, s.climbOut - dt);
  const slow = clamp((p.cruise - s.speed) / (p.cruise - p.min) * 1.6 - 0.6, 0, 1);   // 0 until well under cruise

  if (s.stun > 0 && s.away) {                    // turning away from what it hit
    s.heading += wrap(s.away.heading - s.heading) * (1 - Math.exp(-dt / 0.09));
    s.pitch = ease(s.pitch, s.away.pitch, 0.09, dt);
    s.roll = ease(s.roll, 0, 0.12, dt);
  } else {
    s.away = null;
    s.roll = ease(s.roll, s.aileron * p.bank, p.bankLag, dt);
    const turn = mix(Math.sin(s.roll) / Math.sin(p.bank), s.aileron, T.rudderShare);
    s.heading -= turn * p.turn * (1 + 0.15 * s.boost) * dt;

    let nose = s.elevator * (s.elevator > 0 ? p.climb : p.dive) - slow * T.slowNose;
    if (slow > 0 && s.climbOut <= 0) {           // soft air under a slow plane; a full push down beats it
      const height = s.y - p.radius - world.floor(s.x, s.y, s.z);
      const near = clamp(1 - height / T.cushionHeight, 0, 1);
      nose = mix(nose, Math.max(nose, T.flare), T.cushion * Math.sqrt(near) * slow * clamp((1 + s.elevator) / 0.4, 0, 1));
    }
    if (s.climbOut > 0) nose = Math.max(nose, T.liftNose);
    s.pitch = ease(s.pitch, nose, p.noseLag, dt);
  }
  s.heading = wrap(s.heading);

  const base = mix(input.brake ? p.min : p.cruise, p.boost, s.boost);
  s.speed = ease(s.speed, base - Math.sin(s.pitch) * T.hill, T.speedLag, dt);
  s.speed = clamp(s.speed, p.min * 0.5, p.max);

  const k = Math.exp(-dt / T.kickLag);
  s.kick.x *= k; s.kick.y *= k; s.kick.z *= k;
  const d = direction(s.heading, s.pitch - (s.climbOut > 0 ? 0 : slow * T.slowSink));
  s.vx = d.x * s.speed + s.kick.x; s.vy = d.y * s.speed + s.kick.y; s.vz = d.z * s.speed + s.kick.z;
  move(s, dt, world, p, airHit);
  if (s.mode === 'air') keepMoving(s, dt, world, p);
}

// Moves the ball along its velocity, sliding on everything it meets.
// `onHit` may stop the move by returning true.
function move(s, dt, world, p, onHit) {
  let left = dt;
  for (let i = 0; i < 5 && left > 1e-7; i++) {
    const to = { x: s.x + s.vx * left, y: s.y + s.vy * left, z: s.z + s.vz * left };
    const hit = world.sweep({ x: s.x, y: s.y, z: s.z }, to, p.radius);
    if (!hit) { s.x = to.x; s.y = to.y; s.z = to.z; return; }
    const n = { x: hit.nx, y: hit.ny, z: hit.nz }, v = { x: s.vx, y: s.vy, z: s.vz }, into = -dot(v, n);
    if (hit.depth > 0) pushOut(s, n, hit.depth, world, p);
    if (into <= 0) { left *= 0.5; continue; }
    const time = Math.max(0, left * clamp(hit.t, 0, 1) - T.skin / into);   // stop a hair before it
    s.x += v.x * time; s.y += v.y * time; s.z += v.z * time;
    left -= time;
    s.vx += n.x * into; s.vy += n.y * into; s.vz += n.z * into;
    if (onHit(s, n, into, hit, world, p, v)) return;
  }
}

// Only needed if something put the ball a little inside a surface. Never pushes it into another one.
function pushOut(s, n, depth, world, p) {
  const by = depth + T.skin, to = { x: s.x + n.x * by, y: s.y + n.y * by, z: s.z + n.z * by };
  const hit = world.sweep({ x: s.x, y: s.y, z: s.z }, to, p.radius), t = hit ? hit.t * 0.9 : 1;
  s.x += n.x * by * t; s.y += n.y * by * t; s.z += n.z * by * t;
}

function airHit(s, n, into, hit, world, p, v) {
  if (n.y > 0.7 && Math.abs(s.roll) < T.wheelsRoll) return touch(s, -v.y, hit, p);
  if (Math.abs(n.y) < 0.3 && s.climbOut <= 0 && s.pitch < 0.2 && climbStep(s, world, p)) return touch(s, -v.y, hit, p);
  if (n.y < -0.7) {                              // ceiling: level out and slide
    s.pitch = Math.min(s.pitch, 0); s.climbOut = 0; s.kick.y = Math.min(0, s.kick.y);
    if (into > 4) bump(s, into, hit, p, 0.5);
    return false;
  }
  const along = Math.max(0, dot(s.kick, n) * -1);
  s.kick.x += n.x * along; s.kick.y += n.y * along; s.kick.z += n.z * along;
  if (s.stun > 0) return false;                  // already turning away
  s.away = clearWay(s, n, world, p, into < T.graze ? 0.03 : 0.25);
  if (into < T.graze) { s.stun = 0.1; return false; }
  bump(s, into, hit, p, 1);
  const kick = into * T.kick;
  s.kick = { x: n.x * kick, y: n.y * kick, z: n.z * kick };
  return false;
}

function bump(s, into, hit, p, weight) {
  const force = clamp(into / p.boost, 0, 1) * weight;
  if (s.quiet <= 0) s.events.push({ type: 'bump', force, name: hit.name });
  s.quiet = 0.25;
  if (weight < 1) return;
  s.speed *= 1 - 0.55 * force;
  s.stun = T.stunBase + T.stunHard * force;
}

// The nearest direction that points off the surface and has room ahead.
function clearWay(s, n, world, p, off) {
  const from = { x: s.x, y: s.y, z: s.z }, side = s.aileron || s.roll || 1e-3;
  let best = -Infinity, way = { heading: s.heading, pitch: 0 };
  for (const pitch of [0, 0.35, -0.5, 1.1]) for (let i = 0; i <= 18; i++) for (const sign of i % 18 ? [1, -1] : [1]) {
    const turn = sign * i * 10 * deg, heading = s.heading - turn, d = direction(heading, pitch);
    if (n && dot(d, n) < off) continue;
    const cost = 0.5 * i / 18 + 0.35 * Math.abs(pitch) + (turn * side < 0 ? 0.03 : 0);
    if (1 - cost <= best) continue;
    const hit = world.sweep(from, { x: s.x + d.x * T.look, y: s.y + d.y * T.look, z: s.z + d.z * T.look }, p.radius);
    const score = (hit ? hit.t : 1) - cost;
    if (score > best) { best = score; way = { heading, pitch }; }
  }
  return way;
}

// Whatever the player does, a plane that is going nowhere turns to the clearest way out.
function keepMoving(s, dt, world, p) {
  const a = s.anchor;
  if (!a || Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z) > T.stuckMove) { s.anchor = { x: s.x, y: s.y, z: s.z, time: 0 }; return; }
  if ((a.time += dt) < T.stuckTime) return;
  s.away = clearWay(s, null, world, p, 0);
  s.stun = 0.36; s.kick = { x: 0, y: 0, z: 0 }; s.speed = Math.max(s.speed, p.min);
  a.time = 0;
}

// ---------- on the wheels ----------

function touch(s, sink, hit, p) {
  sink = Math.max(0, sink);
  s.events.push({ type: 'touch', sink, speed: s.speed, x: s.x, y: s.y - p.radius, z: s.z, name: hit.name, heading: s.heading, pitch: s.pitch, roll: s.roll });
  if (sink > 4) s.speed *= 0.75;
  s.stun = 0; s.away = null; s.kick = { x: 0, y: 0, z: 0 }; s.vy = 0;
  setMode(s, 'ground');
  return true;
}

// A thin edge such as a rug: go up on it instead of hitting it.
function climbStep(s, world, p) {
  const d = direction(s.heading, 0), up = { x: s.x, y: s.y + T.stepUp, z: s.z };
  const over = { x: s.x + d.x * 0.1, y: up.y, z: s.z + d.z * 0.1 };
  if (world.sweep({ x: s.x, y: s.y, z: s.z }, up, p.radius) || world.sweep(up, over, p.radius)) return false;
  const top = world.sweep(over, { x: over.x, y: s.y, z: over.z }, p.radius);
  if (!top || top.ny < 0.7) return false;
  s.x = over.x; s.z = over.z; s.y = over.y + (s.y - over.y) * top.t + T.skin;
  return true;
}

function leaveGround(s, p, climb) {
  s.climbOut = climb ? T.liftTime : 0;
  if (climb) s.pitch = Math.max(s.pitch, 0);
  s.speed = Math.max(s.speed, p.min * 0.5);
  setMode(s, 'air');
}

function drive(s, input, dt, world, p) {
  // Boost, or a strong pull at flying speed, goes back up as soon as the nose is level.
  const pull = s.mode === 'ground' && s.modeTime > 0.15 && s.elevator > 0.5 && s.speed > p.cruise * 0.85;
  if (s.mode !== 'roll' && ((input.boost && (!s.boostHeld || s.modeTime > 0.3)) || pull)) s.goAgain = true;
  if (s.goAgain && s.pitch > -3 * deg) {
    if (s.speed >= p.min) return leaveGround(s, p, true);
    takeOff(s);
  }

  if (s.mode === 'roll') {
    const liftSpeed = p.cruise * T.liftSpeed;
    s.speed += liftSpeed / T.rollTime * dt;
    if (s.speed >= liftSpeed) return leaveGround(s, p, true);
  } else if (s.mode === 'ground') {
    s.speed = Math.max(0, s.speed - (input.brake ? T.brakeGround : T.coastGround) * dt);
    if (s.speed === 0) setMode(s, 'stopped');
  }
  s.heading = wrap(s.heading - s.aileron * T.groundTurn * clamp(s.speed / p.min, 0, 1) * dt);
  s.roll = ease(s.roll, 0, 0.1, dt);
  const rotate = s.mode === 'roll' ? clamp(s.speed / p.cruise - 0.6, 0, 1) * 0.4 : 0;
  s.pitch = ease(s.pitch, rotate, 0.12, dt);
  const d = direction(s.heading, 0);
  s.vx = d.x * s.speed; s.vy = 0; s.vz = d.z * s.speed;
  if (s.speed > 0) move(s, dt, world, p, groundHit);
  if (s.mode !== 'air') settle(s, world, p);
}

function groundHit(s, n, into, hit, world, p, v) {
  if (n.y > 0.7) return false;
  if (climbStep(s, world, p)) return true;
  if (s.mode === 'roll') {                       // no room to run: turn away and fly
    s.away = clearWay(s, { x: n.x, y: 0, z: n.z }, world, p, 0.05);
    s.heading = s.away.heading;                  // a touch ends the stun, so turn now or it runs into the same thing for ever
    bump(s, into, hit, p, 1);
    leaveGround(s, p, true);
    return true;
  }
  if (into > 0.5) bump(s, into, hit, p, 0.5);
  s.speed = Math.max(0, dot({ x: s.vx, y: 0, z: s.vz }, direction(s.heading, 0))) * 0.8;
  return true;
}

// Stay on the surface, follow a small step down, or fly off an edge.
function settle(s, world, p) {
  const hit = world.sweep({ x: s.x, y: s.y, z: s.z }, { x: s.x, y: s.y - T.stepUp, z: s.z }, p.radius);
  // Leaning on something steep counts as standing: there is nowhere to fall.
  if (hit && (hit.ny > 0.4 || hit.t < 0.05)) s.y -= Math.max(0, T.stepUp * hit.t - T.skin);
  else leaveGround(s, p, s.mode === 'roll');
}
