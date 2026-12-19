// Only with ?test in the address: a pink cross on each runway, how far it moved, and results to copy.
import * as THREE from 'three';
import { flat } from './rules.js';

const KEY = 'plane-log-1';
export function testTools(game, say) {
  let log = { landings: [], drift: [] }, which = -1, aim = null; const marks = [];
  try { log = JSON.parse(localStorage.getItem(KEY)) || log; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch {} };
  const box = document.createElement('div'); box.id = 'test'; document.body.append(box);
  const button = (text, f) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => f(b); box.append(b); return b; };
  const measure = button('Measure', () => {
    if (which < 0) { const d = game.runways.map((a) => flat(a, game.cam)); which = d[1] < d[0] ? 1 : 0; return say(`Put a coin on the pink cross once. Now point the ring at the coin of runway ${which + 1} and tap again.`); }
    if (!aim) return say('Point at the floor.');
    const cm = Math.round(flat(aim, game.runways[which]) * 100); log.drift.push({ t: Date.now(), runway: which + 1, cm }); save(); which = -1;
    say(`The runway moved ${cm} cm. ${cm <= 30 ? 'That passes.' : 'That is too much.'}`);
  });
  button('Copy results', async (b) => {
    const l = log.landings, list = (a) => a.join(', ') || 'none';
    const t = `Landings: ${l.length}\nScores: ${list(l.map((x) => x.total))}\nSink m/s: ${list(l.map((x) => x.sink))}\nDrift cm: ${list(log.drift.map((x) => x.cm))}\nPhone: ${navigator.userAgent}`;
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { prompt('Copy this:', t); }
  });
  return {
    get pointing() { return which >= 0; },
    landed(r) { log.landings.push({ t: Date.now(), total: r.total, sink: +r.sink.toFixed(2), angle: Math.round(r.off * 57.3) }); save(); },
    tick(root, point) {
      aim = point; measure.hidden = !game.runways.length || game.flying;
      while (marks.length < game.runways.length) for (const [w, l] of [[0.12, 0.014], [0.014, 0.12]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b6b })); m.userData.i = marks.length; root.add(m); if (w < l) marks.push(m); else (root.userData.bars ||= []).push(m); }
      for (const m of [...marks, ...(root.userData.bars || [])]) { const a = game.runways[m.userData.i]; m.visible = !!a; if (a) m.position.set(a.x, 0.01, a.z); }
    },
  };
}
