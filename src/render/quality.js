// Decides how much detail the phone can carry. No three.js, so Node can test it.
// Level 0 is the best picture. Goes down within a second, up only after a long calm, and never back
// to a level that was too slow twice. A phone held at 30 frames by its battery saver is left alone.

export const LEVELS = [
  { ratio: 2, shadow: 1024, air: 1 },
  { ratio: 1.7, shadow: 1024, air: 1 },
  { ratio: 1.45, shadow: 1024, air: 0.5 },
  { ratio: 1.2, shadow: 512, air: 0.5 },
  { ratio: 1, shadow: 512, air: 0 },
];
const FRAME = 1 / 60, SLOW = 1.22, GOOD = 1.06, DOWN = 0.9, UP = 10, REST = 1, HELP = 0.9;

export function createStepper(start = 1, count = LEVELS.length) {
  const last = count - 1, fails = new Array(count).fill(0);
  let level = start, goal = FRAME, mean = FRAME, slow = 0, calm = 0, rest = REST, age = 99, from = null;
  const go = (to) => { level = to; slow = calm = 0; rest = REST; };
  return {
    get level() { return level; }, get mean() { return mean; },
    /** Seconds since the last frame. True when the level changed. */
    feed(dt) {
      if (!(dt > 0) || dt > 0.25) return false;              // the page was asleep or loading
      mean += (Math.min(dt, goal * 3) - mean) * (1 - Math.exp(-dt / 0.3)); age += dt;      // one hiccup is not a trend
      if (goal > FRAME && mean < FRAME * 1.1) goal = FRAME;
      if ((rest -= dt) > 0) return false;                    // a new level needs a moment to show
      if (mean > goal * SLOW) { slow += dt; calm = 0; } else { slow = Math.max(0, slow - dt * 2); calm = mean < goal * GOOD ? calm + dt : 0; }
      if (slow > DOWN) {
        from ??= { level, mean };
        if (from.level - level <= -2 && mean > from.mean * HELP) {   // two steps did not help: detail is not what holds it
          goal = mean; const back = from.level; from = null; go(back); return true;
        }
        if (level === last) { slow = 0; return false; }
        if (age < 20) fails[level]++;                        // we only just came up here
        go(level + 1); return true;
      }
      if (calm > 2) from = null;
      if (goal === FRAME && calm > UP * (1 + (fails[level - 1] || 0)) && level > 0 && fails[level - 1] < 2) { age = 0; go(level - 1); return true; }
      return false;
    },
  };
}
