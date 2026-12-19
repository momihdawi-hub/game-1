// Keeps our share of a frame short: the viewer sends the next pose only when the page has finished.
// Counts for the report as well. Pure.
export const BUDGET = 8;                                   // ms of JavaScript a frame
const SLOW = 1 / 24, TRY = 1.5, CALM = 6;                  // s a frame; s of trouble until less is done; s of peace until more is
const LEVELS = [{ hits: 8, photos: true, every: 1 }, { hits: 5, photos: true, every: 2 }, { hits: 3, photos: false, every: 3 }, { hits: 2, photos: false, every: 6 }];

export function createPace() {
  let level = 0, bad = 0, good = 0, work = 0, gap = 1 / 60, n = 0, sum = 0, time = 0, worst = 0, over = 0, casts = 0, hits = 0, from = 0;
  const recent = [];
  return {
    /** ms: our work in this frame. dt: seconds since the last one. */
    add(ms, dt) {
      work += (ms - work) * 0.08; gap += (Math.min(dt, 0.3) - gap) * 0.08;
      n++; sum += ms; time += dt; if (n > 30) worst = Math.max(worst, ms); if (ms > BUDGET) over++;
      recent.push(dt); if (recent.length > 60) recent.shift();
      const trouble = work > BUDGET || gap > SLOW;
      bad = trouble ? bad + dt : 0; good = trouble ? 0 : good + dt;
      if (bad > TRY && level < LEVELS.length - 1) { level++; bad = 0; } else if (good > CALM && level && work < BUDGET * 0.6) { level--; good = 0; }
    },
    cast(count) { casts += count; }, hit(count) { hits += count; },
    begin() { from = time; casts = hits = 0; },
    get can() { return LEVELS[level]; }, get level() { return level; }, get work() { return work; },
    get fps() { return recent.length / Math.max(0.001, recent.reduce((a, b) => a + b, 0)); },
    get stats() { const t = Math.max(0.001, time - from); return { frames: n, fps: n / Math.max(0.001, time), ms: sum / Math.max(1, n), worst, over: over / Math.max(1, n), casts: casts / t, hits: hits / t, seconds: t, level }; },
  };
}
