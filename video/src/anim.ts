// Frame-driven motion helpers. Nothing here reads the clock: every value comes from the frame number.
import { Easing, interpolate, interpolateColors, spring } from 'remotion'
import { FPS } from './config'

export const ease = {
  in: Easing.bezier(0.16, 1, 0.3, 1), // fast entrance
  sharp: Easing.bezier(0.7, 0, 0.84, 0), // sharp acceleration
  smooth: Easing.bezier(0.65, 0, 0.35, 1), // smooth transformation
  pop: Easing.bezier(0.34, 1.56, 0.64, 1), // playful overshoot
  settle: Easing.bezier(0.22, 1, 0.36, 1), // soft settlement
  linear: (t: number) => t,
}

/** Value between a and b over frames [f0, f1], held outside that range. */
export function tw(frame: number, f0: number, f1: number, a: number, b: number, e = ease.smooth) {
  return interpolate(frame, [f0, f1], [a, b], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
}

/** Piecewise keyframes: [[frame, value], ...], one easing for every segment. */
export function keys(frame: number, k: [number, number][], e = ease.smooth) {
  return interpolate(
    frame,
    k.map((p) => p[0]),
    k.map((p) => p[1]),
    { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  )
}

export function colour(frame: number, f0: number, f1: number, a: string, b: string) {
  const t = tw(frame, f0, f1, 0, 1)
  return interpolateColors(t, [0, 1], [a, b])
}

// mass 0.8, damping 15, stiffness 220 as the spec asks; a faster one for pills and cards
export const SPRING = { mass: 0.8, damping: 15, stiffness: 220 }
export const SPRING_FAST = { mass: 0.6, damping: 13, stiffness: 320 }

export function pop(frame: number, start: number, config = SPRING_FAST) {
  return spring({ frame: frame - start, fps: FPS, config })
}

/** 0.3 → 1.08 → 1.0, the entrance the spec gives the pills. */
export function popScale(frame: number, start: number) {
  return keys(frame, [[start, 0.3], [start + 7, 1.08], [start + 13, 1]], ease.settle)
}

/** mulberry32: the same numbers on every render. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A stable random number for (seed, index), for per-frame scrambles. */
export function hash(seed: number, i: number) {
  return seeded(seed * 9973 + i * 7919)()
}

// ---- Curves -----------------------------------------------------------------------------------------------------

type P = [number, number]

function cubic(p0: P, p1: P, p2: P, p3: P, t: number): P {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]
}

/**
 * A chain of cubic Bézier segments, sampled by arc length so equal steps along it are equal distances.
 * points: start, c1, c2, end, c1, c2, end, ...
 */
export function pathSampler(points: P[], samples = 600) {
  const segs: [P, P, P, P][] = []
  for (let i = 0; i + 3 < points.length; i += 3) segs.push([points[i], points[i + 1], points[i + 2], points[i + 3]])
  const table: { len: number; p: P }[] = []
  let len = 0
  let prev = segs[0][0]
  for (let s = 0; s <= samples; s++) {
    const g = (s / samples) * segs.length
    const k = Math.min(Math.floor(g), segs.length - 1)
    const p = cubic(...segs[k], g - k)
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1])
    table.push({ len, p })
    prev = p
  }
  const total = len
  return (u: number): P => {
    const target = Math.max(0, Math.min(1, u)) * total
    let lo = 0
    let hi = table.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (table[mid].len < target) lo = mid + 1
      else hi = mid
    }
    const b = table[lo]
    const a = table[Math.max(0, lo - 1)]
    const span = b.len - a.len || 1
    const r = (target - a.len) / span
    return [a.p[0] + (b.p[0] - a.p[0]) * r, a.p[1] + (b.p[1] - a.p[1]) * r]
  }
}

/** ₹ amount in Indian grouping: 19000 → ₹19,000, 600000 → ₹6,00,000. */
export function rupees(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}
