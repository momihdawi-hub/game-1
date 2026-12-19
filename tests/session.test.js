import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/session.js';
import { createSolid } from '../src/world/collide.js';
import { loadContent } from '../src/world/content.js';

const content = await loadContent('docs/v3/example/'), world = createSolid(content);

test('every mission starts, leaves the runway and keeps moving for a minute without a thumb', () => {
  for (const def of content.missions) {
    const g = createSession(def, world, { random: () => 0.5 }); g.go(); let still = 0, worst = 0, flew = false;
    for (let i = 0; i < 3600 && !g.over; i++) { g.update(1 / 60, { x: 0.35, y: 0.05 }); const s = g.s; flew ||= s.mode === 'air'; still = s.speed < 1 ? still + 1 / 60 : 0; worst = Math.max(worst, still); assert.ok(Number.isFinite(s.x + s.y + s.z) && world.room(s), `${def.id} left the house`); }
    assert.ok(flew, def.id); assert.ok(worst < 3, `${def.id} stood still for ${worst.toFixed(1)} s`);
  }
});

test('landing too early does not spoil the landing after it', () => {
  for (const def of content.missions.filter((m) => m.steps.length)) {
    const g = createSession(def, world, { random: () => 0.5 }); g.go();
    for (let i = 0; i < 240; i++) g.update(1 / 60, { x: 0, y: 0.4 });
    const r = g.end, d = { x: -Math.sin(r.heading), z: -Math.cos(r.heading) };
    const place = () => Object.assign(g.s, { x: r.x - d.x * 9, y: r.y + 1.6, z: r.z - d.z * 9, heading: r.heading, pitch: -0.1, roll: 0, speed: 7, vx: 0, vy: 0, vz: 0, boost: 0, elevator: 0, aileron: 0, mode: 'air', events: [] });
    const land = () => { place(); const seen = []; for (let i = 0; i < 400; i++) { seen.push(...g.update(1 / 60, { x: 0, y: -0.15, brake: true }).filter((e) => e.type === 'not-yet' || e.type === 'over')); if (seen.length) break; } return seen[0]; };
    assert.equal(land()?.type, 'not-yet', def.id);
    for (let i = 0; i < 90; i++) g.update(1 / 60, { x: 0, y: 0.6, boost: true });
    g.mission.restore({ ...g.mission.snapshot(), step: def.steps.length });
    assert.equal(land()?.type, 'over', `${def.id}: the second landing must count`);
  }
});
