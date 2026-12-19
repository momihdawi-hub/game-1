import { RIM, TILT_FULL, TILT_DEAD, reach, shape, follow, smooth, upVector, toScreen, levelSides, tiltFrom } from './shape.js'
import { ICONS, addStyle } from './style.js'

const FOLLOW = 0.02     // smoothing while steering, seconds. Short: flight adds 0.045 of its own
const RELEASE = 0.045  // and back to zero: 95% gone in 0.14 s
const SLIDE = 14        // px a thumb slides on a button before it also steers
const OTHER_UI = 'button,a,input,select,textarea,label,[role=button],[data-no-stick]'

/**
 * Thumb and tilt steering. Starts hidden: call show(true) when flying starts.
 * options: { tilt: false, invertY: false, side: 'right' (the boost corner), sensitivity: 1 }
 */
export function createInput(element, options = {}) {
  const opts = { tilt: false, invertY: false, side: 'right', sensitivity: 1 }
  const off = new AbortController()
  const on = (target, types, fn, more) =>
    types.split(' ').forEach(t => target?.addEventListener(t, fn, { signal: off.signal, ...more }))

  addStyle()
  const root = document.createElement('div')
  root.className = 'in-root'
  root.hidden = true
  root.innerHTML = '<div class="in-stick" aria-hidden="true"><div class="in-base"></div><div class="in-knob"></div></div>'
    + ['boost', 'brake'].map(k => `<button type="button" class="in-btn in-${k}" data-in="${k}" aria-label="${k === 'boost' ? 'Boost' : 'Brake'}">`
      + `<svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[k]}</svg><span aria-hidden="true">${k.toUpperCase()}</span></button>`).join('')
  if (getComputedStyle(element).position === 'static') element.style.position = 'relative'
  element.append(root)
  const stickEl = root.querySelector('.in-stick'), knob = root.querySelector('.in-knob')
  const buttons = { boost: root.querySelector('.in-boost'), brake: root.querySelector('.in-brake') }

  // ---- thumbs ----
  const thumbs = new Map()    // pointerId → { id, x, y, sx, sy, button, touch }
  let stick = null            // { thumb, base }: base is null until the next move after a rotation
  let shown = false, rim = RIM, width = innerWidth
  let x = 0, y = 0

  const held = name => { for (const t of thumbs.values()) if (t.button === name) return true; return false }
  const grab = thumb => { stick = { thumb, base: { x: thumb.x, y: thumb.y } } }

  function draw() {
    for (const k in buttons) buttons[k].classList.toggle('in-down', held(k))
    stickEl.classList.toggle('in-on', !!stick?.base)
    if (!stick?.base) return
    const { base, thumb } = stick, box = element.getBoundingClientRect()
    stickEl.style.transform = `translate(${base.x - box.left}px,${base.y - box.top}px)`
    knob.style.transform = `translate(-50%,-50%) translate(${thumb.x - base.x}px,${thumb.y - base.y}px)`
  }

  function drop(id) {
    const thumb = thumbs.get(id)
    if (!thumb) return
    thumbs.delete(id)
    if (stick?.thumb === thumb) {
      stick = null
      // swapping thumbs: one already resting on the glass takes over, from zero
      for (const t of thumbs.values()) if (!t.button) { grab(t); break }
    }
    draw()
  }
  function dropTouches() { for (const t of [...thumbs.values()]) if (t.touch) drop(t.id) }
  function dropAll() { thumbs.clear(); stick = null; x = y = 0; draw() }

  on(element, 'pointerdown', e => {
    if (!shown || e.button > 0) return
    const name = e.target.closest?.('[data-in]')?.dataset.in
    if (!name && e.target.closest?.(OTHER_UI)) return
    const touch = e.pointerType !== 'mouse'
    if (touch && e.isPrimary) dropTouches()    // first finger down: any older one is a lost release
    const thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button: name, touch }
    thumbs.set(thumb.id, thumb)
    if (!name && (!stick || stick.thumb.button)) grab(thumb)
    if (!touch) try { element.setPointerCapture(e.pointerId) } catch {}
    draw()
  })
  on(window, 'pointermove', e => {
    const thumb = thumbs.get(e.pointerId)
    if (!thumb) return
    if (!thumb.touch && !(e.buttons & 1)) return drop(thumb.id)
    thumb.x = e.clientX; thumb.y = e.clientY
    // one-handed: hold a button and slide to steer at the same time
    if (!stick && thumb.button && !tiltLive() && Math.hypot(thumb.x - thumb.sx, thumb.y - thumb.sy) > SLIDE) grab(thumb)
    if (stick?.thumb === thumb) stick.base = follow(stick.base ?? { x: thumb.x, y: thumb.y }, thumb, rim)
  }, { capture: true })
  on(window, 'pointerup pointercancel', e => drop(e.pointerId), { capture: true })
  on(window, 'touchend touchcancel', e => { if (!e.touches.length) dropTouches() }, { capture: true })

  // ---- lost focus, rotation ----
  const pause = () => { dropAll(); sample = null }
  on(window, 'blur pagehide', pause)
  on(document, 'visibilitychange', () => { if (document.hidden) pause() })
  on(window, 'resize orientationchange', () => {
    if (innerWidth === width) return          // only the browser's bars moved
    width = innerWidth
    for (const t of thumbs.values()) { t.sx = t.x; t.sy = t.y }
    if (stick) stick.base = null
    draw()
  })

  // ---- keep the browser's own gestures away: back swipe, zoom, selection, long press ----
  const ours = e => shown && (e.target.closest?.('[data-in]') || !e.target.closest?.(OTHER_UI))
  const block = e => { if (ours(e) && e.cancelable) e.preventDefault() }
  on(element, 'touchstart touchmove gesturestart gesturechange dblclick contextmenu selectstart dragstart', block, { passive: false })

  // ---- tilt ----
  let sample = null, neutral = null, angle = 0, listening = false, asked = 0
  // iOS has had window.orientation for longest, with the same sign on every version
  const screenAngle = () => window.orientation ?? screen.orientation?.angle ?? 0
  const tiltLive = () => opts.tilt && !!sample

  function listen() {
    if (listening || !('DeviceOrientationEvent' in window)) return
    listening = true
    on(window, 'deviceorientation', e => {
      if (e.beta != null && e.gamma != null && !document.hidden) sample = upVector(e.beta, e.gamma)
    })
  }
  function readTilt() {
    const now = screenAngle(), up = toScreen(sample, now)
    if (now !== angle) { angle = now; neutral &&= levelSides(neutral) }
    neutral ??= up
    const t = tiltFrom(neutral, up)
    return shape(t.x, t.y, TILT_FULL * reach(opts.sensitivity), TILT_DEAD)
  }
  function calibrate() { neutral = null }     // the next reading becomes neutral

  /** Call from a tap. Resolves true when tilt really works, else false and the thumb steers. */
  async function askTilt() {
    const turn = ++asked
    let ok = false
    try {
      const E = window.DeviceOrientationEvent
      ok = !!E && (!E.requestPermission || await E.requestPermission() === 'granted')
      if (ok) {
        listen()
        for (let i = 0; i < 20 && !sample; i++) await new Promise(r => setTimeout(r, 50))
        ok = !!sample
      }
    } catch { ok = false }
    if (turn !== asked || off.signal.aborted) return null     // turned off, or asked again, meanwhile: no answer
    opts.tilt = ok
    if (ok) calibrate()
    return ok
  }

  // ---- what the game uses ----
  function set(more = {}) {
    for (const k in opts) if (more[k] !== undefined) opts[k] = more[k]
    if (more.tilt === false) asked++
    if (more.tilt) { calibrate(); listen() }
    rim = RIM * reach(opts.sensitivity)
    root.style.setProperty('--in-rim', rim + 'px')
    const left = opts.side === 'left'
    for (const [k, l] of [['boost', left], ['brake', !left]]) {
      buttons[k].classList.toggle('in-l', l)
      buttons[k].classList.toggle('in-r', !l)
    }
  }

  function read(dt) {
    if (!shown) return { x: 0, y: 0, boost: false, brake: false }
    let to = { x: 0, y: 0 }
    if (stick?.base) to = shape(stick.thumb.x - stick.base.x, stick.base.y - stick.thumb.y, rim)
    if (!to.x && !to.y && tiltLive()) to = readTilt()
    if (opts.invertY) to.y = -to.y
    const tau = to.x || to.y ? FOLLOW : RELEASE
    x = smooth(x, to.x, dt, tau)
    y = smooth(y, to.y, dt, tau)
    if (stick) draw()
    return { x, y, boost: held('boost'), brake: held('brake') }
  }

  function show(want) {
    shown = !!want
    dropAll()
    root.hidden = !shown
    element.classList.toggle('in-host', shown)
  }

  function dispose() {
    show(false)
    off.abort()
    root.remove()
  }

  set(options)
  return { read, set, calibrate, askTilt, show, dispose }
}
