// How the bill moves when it is pulled, let go, or torn off. Plain maths, no DOM: pixels and seconds.
export const TEAR_PX = 74 // pulled (or heading) this far down, the paper tears off
export const STRETCH_FROM = 120 // past this the paper resists instead of stopping dead
const STRETCH_ROOM = 40
const CARRY_S = 0.099 // how far a flick carries on: a touch-style slowdown of 1% per millisecond
const VELOCITY_WINDOW_MS = 80
const SNAP_RATE = (2 * Math.PI) / 0.4 // a critically damped spring with a 0.4 s response: no bounce
const GRAVITY = 4000
const FALL_PX = 180
const MIN_FALL_SPEED = 200 // so the "Tear off" button also starts with a tug
const FADE_FROM = 0.6

/** Finger distance -> paper distance. */
export function stretch(raw) {
  if (raw <= STRETCH_FROM) return Math.max(0, raw)
  return STRETCH_FROM + STRETCH_ROOM * (1 - 1 / ((raw - STRETCH_FROM) / STRETCH_ROOM + 1))
}

/** Paper distance -> finger distance, so grabbing a moving paper never makes it jump. */
export function unstretch(y) {
  if (y <= STRETCH_FROM) return y
  return STRETCH_FROM + STRETCH_ROOM * (1 / (1 - (y - STRETCH_FROM) / STRETCH_ROOM) - 1)
}

/** @param {{y:number, t:number}[]} points pointer positions, t in ms. Returns px per second. */
export function velocityOf(points, now) {
  const recent = points.filter((p) => now - p.t <= VELOCITY_WINDOW_MS)
  if (recent.length < 2) return 0
  const [a, b] = [recent[0], recent[recent.length - 1]]
  return b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0
}

export const willTear = (y, velocity) => y + velocity * CARRY_S > TEAR_PX

/** Where a released paper is after t seconds on its way back to the slot. */
export function snapBack(y0, velocity, t) {
  const y = (y0 + (velocity + SNAP_RATE * y0) * t) * Math.exp(-SNAP_RATE * t)
  const done = t > 0 && y < 0.3
  return { y: done ? 0 : y, opacity: 1, done }
}

/** Where a torn paper is after t seconds. */
export function fall(y0, velocity, t) {
  const dropped = Math.max(velocity, MIN_FALL_SPEED) * t + (GRAVITY * t * t) / 2
  const p = Math.min(dropped / FALL_PX, 1)
  return { y: y0 + dropped, opacity: p <= FADE_FROM ? 1 : (1 - p) / (1 - FADE_FROM), done: p === 1 }
}
