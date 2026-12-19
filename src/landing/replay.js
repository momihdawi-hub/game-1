// Remembers the last few seconds of flight so the game can show the landing again.
// Times are seconds. Frames sit on a steady grid, whatever the frame rate.
const RATE = 30;          // frames kept per second
const SECONDS = 6;        // how far back it remembers
const MAX_FRAME = 0.25;   // s, a longer frame means the game was paused: the pause is cut out

const ANGLES = ['heading', 'pitch', 'roll'];
const LINEAR = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'speed', 'throttle', 'boost', 'aileron', 'elevator', 'rudder'];
const FIELDS = [...LINEAR, ...ANGLES], N = FIELDS.length, FIRST_ANGLE = LINEAR.length;

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const blend = (a, b, t, i) => (i < FIRST_ANGLE ? a + (b - a) * t : a + wrap(b - a) * t);

export function createReplay(seconds = SECONDS) {
  const size = Math.round(seconds * RATE) + 1;
  const data = new Float64Array(size * N), prev = new Float64Array(N), now = new Float64Array(N);
  let count = 0, clock = 0, type = null;
  const at = (k, i) => data[(k % size) * N + i];
  const oldest = () => Math.max(0, count - size);

  return {
    /** Seconds that can be played back. */
    get duration() { return count ? (count - 1 - oldest()) / RATE : 0; },

    /** Call once per frame after the flight step. */
    push(s, dt) {
      type = s.type;
      for (let i = 0; i < N; i++) now[i] = s[FIELDS[i]] || 0;
      if (!count) { data.set(now, 0); count = 1; clock = 0; }
      else {
        const step = Math.min(Math.max(dt, 0), MAX_FRAME), from = clock;
        clock += step;
        while (count / RATE <= clock + 1e-9) {
          const t = step ? Math.min(1, (count / RATE - from) / step) : 1, row = (count % size) * N;
          for (let i = 0; i < N; i++) data[row + i] = blend(prev[i], now[i], t, i);
          count++;
        }
      }
      prev.set(now);
    },

    /** The plane at t seconds: 0 is the oldest moment, `duration` the newest. Pass `out` to reuse an object. */
    sample(t, out = {}) {
      if (!count) return null;
      const f = oldest() + Math.min(Math.max(t, 0), this.duration) * RATE;
      const a = Math.min(Math.floor(f + 1e-9), count - 1), b = Math.min(a + 1, count - 1), k = Math.max(0, f - a);
      for (let i = 0; i < N; i++) {
        const v = blend(at(a, i), at(b, i), k, i);
        out[FIELDS[i]] = i < FIRST_ANGLE ? v : wrap(v);
      }
      out.type = type;
      return out;
    },

    clear() { count = 0; clock = 0; },
  };
}
