// Small helpers without a page, so they can be tested in Node.
const CODES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => CODES[c])
export const raw = (html) => ({ raw: String(html) })
const put = (v) => Array.isArray(v) ? v.map(put).join('') : v?.raw !== undefined ? v.raw : v === false || v == null ? '' : esc(v)
/** html`<b>${text}</b>` escapes every value that is not raw() or html`` itself. */
export const html = (parts, ...values) => raw(parts.reduce((out, p, i) => out + put(values[i - 1]) + p))

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** 75.4 → 1:15 */
export const clock = (s) => { const t = Math.max(0, Math.floor(s || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
/** House units (10 cm) to metres: whole ones, and fifths below 2 m. */
export const metres = (u) => { const m = Math.max(0, u || 0) / 10; return m < 2 ? `${(Math.round(m * 5) / 5).toFixed(1)} m` : `${Math.round(m)} m` }

/** Where the off-screen arrow sits: the point of the box's edge in the direction `angle` (0 up, grows clockwise). */
export function edge(angle, box) {
  const x = Math.sin(angle), y = -Math.cos(angle), w = (box.right - box.left) / 2, h = (box.bottom - box.top) / 2
  const k = Math.min(w / Math.max(Math.abs(x), 1e-6), h / Math.max(Math.abs(y), 1e-6))
  return { x: box.left + w + x * k, y: box.top + h + y * k }
}

// Landing dial. The ring is where the plane should be; 1 is the limit of the landing hints.
export const FAST = 11.5, SLOWEST = 4, FASTEST = 19      // units/s
export function dial(g, speed) {
  const d = Math.max(0, g.distance)
  return {
    x: clamp(g.across / (1.2 + 0.12 * d), -2.4, 2.4),
    y: clamp((g.wanted - g.height) / (0.9 + 0.14 * d), -2.4, 2.4),         // too high is up
    turn: clamp(-g.angle * 180 / Math.PI, -80, 80),                         // heading grows to the left
    speed: clamp((speed - SLOWEST) / (FASTEST - SLOWEST), 0, 1), fast: speed > FAST,
  }
}
