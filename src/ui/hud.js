// What is on the glass while flying. update() runs every frame, so it touches the page only when a value changed.
import { clock, metres, edge, dial } from './html.js'
import { icon } from './icons.js'
import { HINTS, COACH, STEPS, T } from './text.js'

const SEEN = 'toy-plane-hints', STAY = 5200
const SETTLE = 2, FAR = 15                        // seconds in the air or units away before the distance shows
const TONE = { good: 'good', flare: 'good', 'too-fast': 'bad', 'go-around': 'bad' }
const SILENT = ['runway', 'ring', 'sight']      // steps that need no word about doing the job

export function createHud(section, { store, busy = () => false }) {
  const at = Object.fromEntries([...section.querySelectorAll('[data-at]')].map((el) => [el.dataset.at, el]))
  const last = new Map(), put = (key, value, apply) => { if (last.get(key) !== value) { last.set(key, value); apply(value) } }
  let box, timer, coached, away = false
  try { coached = new Set(JSON.parse(store?.getItem(SEEN)) ?? []) } catch { coached = new Set() }

  // Clear of the top row, of the landing guide and of the two thumb buttons
  function measure() {
    const w = innerWidth, h = innerHeight, wide = w > h, side = wide ? 130 : 42
    box = { left: side, right: w - side, top: 112, low: wide ? 112 : 240, clear: wide ? 350 : side, bottom: h - (wide ? 50 : 160) }
  }
  measure()

  /** One small lesson, once in a lifetime. Waits its turn when another one is up. */
  function hint(id) {
    if (!COACH[id] || coached.has(id) || timer || busy()) return false
    coached.add(id)
    try { store?.setItem(SEEN, JSON.stringify([...coached])) } catch { /* it shows again next time */ }
    at.coach.innerHTML = (id === 'steer' ? '<i class="thumb"></i>' : '') + '<p></p>'
    at.coach.lastChild.textContent = COACH[id]
    at.coach.classList.add('on')
    timer = setTimeout(() => { timer = 0; at.coach.classList.remove('on') }, STAY)
    return true
  }

  /** target.angle: where it is on the screen in radians, 0 right, growing anticlockwise, as atan2(up, right). */
  function update(v) {
    const { target, guide, step = 0, steps = 0 } = v, kind = target?.kind ?? 'runway', landing = !!guide?.active
    put('kind', kind, (k) => { at.ico.innerHTML = icon(k); at.job.dataset.kind = k; at.job.setAttribute('aria-label', STEPS[k] ?? '') })
    away ||= v.time >= SETTLE || target?.distance >= FAR       // right after the start the next runway may be the one below
    put('far', !target ? '' : away ? metres(target.distance) : T.go, (t) => { at.far.textContent = t })
    put('time', clock(v.time), (t) => { at.time.textContent = t })
    put('late', v.gold > 0 && v.time > v.gold, (on) => at.time.parentNode.classList.toggle('late', on))
    put('pips', `${step}/${steps}`, () => {
      at.pips.innerHTML = steps ? Array.from({ length: steps + 1 }, (_, i) => `<i class="${i < step ? 'done' : i === step ? 'now' : ''}"></i>`).join('') : ''
    })

    const off = away && !!target?.off && Number.isFinite(target.angle)
    put('off', off, (on) => { at.off.hidden = !on })
    if (off) {
      const deg = 90 - Math.round(target.angle * 60 / Math.PI) * 3, p = edge(deg * Math.PI / 180, landing ? { ...box, top: box.low, left: box.clear } : timer ? { ...box, top: box.low } : box)
      put('offAt', `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) rotate(${deg}deg)`, (t) => { at.off.style.transform = t })
    }

    put('landing', landing, (on) => { at.guide.hidden = !on })
    if (landing) {
      const d = dial(guide, v.speed ?? 0), id = v.hint ?? guide.hint ?? 'good'
      put('dot', `translate(${(d.x * 15).toFixed(1)} ${(d.y * 15).toFixed(1)}) rotate(${Math.round(d.turn)})`, (t) => at.dot.setAttribute('transform', t))
      put('speed', Math.round(d.speed * 100), (n) => { at.speed.style.left = n + '%' })
      put('hint', id, () => { at.hint.textContent = HINTS[id] ?? HINTS.good; at.guide.dataset.tone = TONE[id] ?? 'fix' })
    }

    if (v.time > 0.4) hint('steer')
    if (v.time > 8 && !SILENT.includes(kind) && target.distance < 80) hint('job')
    if (landing) hint('land')
  }
  return { update, hint, measure, dispose: () => clearTimeout(timer) }
}
