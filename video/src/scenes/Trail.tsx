// Scenes 11–12 (8.400–10.700 s): round tokens from the run (the money lost, the mark, a try, a percent, the return…)
// stack in from the left over the cards, then the frame cuts to white, they shrink and run along one curve, sampled by
// arc length so they stay evenly spaced, and leave on the right, uncovering the RuleBreaker wordmark, which holds.
import type { ReactNode } from 'react'
import { C, FONT, TRACK, f, px, py } from '../config'
import { colour, ease, keys, pathSampler, tw } from '../anim'
import { Blur } from '../shared'

const CUT = f(8.73)

type Token = { bg: string; ink: string; body: ReactNode }
const TOKENS: Token[] = [
  { bg: C.cream, ink: C.red, body: <span style={{ fontWeight: 700, letterSpacing: TRACK.lg }}>₹19,000</span> },
  { bg: C.ink, ink: C.cream, body: <span style={{ fontFamily: FONT.mark, fontWeight: 400 }}>R</span> },
  { bg: C.mint, ink: C.ink, body: 'try 1' },
  { bg: C.blue, ink: C.ink, body: '8%' },
  { bg: C.inkMid, ink: C.white, body: '↩' },
  { bg: C.grey, ink: C.ink, body: '₹' },
  { bg: C.green, ink: C.cream, body: '✓' },
  { bg: '#F2CF95', ink: C.ink, body: '+3%' },
  { bg: C.bluePale, ink: C.ink, body: '15' },
]

// the spec's spline, in % of the canvas
const PATH = pathSampler(
  ([
    [-10, -12],
    [12, -7], [24, 9], [32, 27],
    [42, 43], [51, 63], [64, 73],
    [77, 84], [91, 80], [111, 43],
  ] as [number, number][]).map(([x, y]) => [px(x), py(y)] as [number, number]),
)
const SPACING = 0.06 // along the path, as a share of its length

function Disc({ token, size, x, y, vx, i }: { token: Token; size: number; x: number; y: number; vx: number; i: number }) {
  // token text scales with the disc; the leader's amount is longer, so it gets a smaller share
  const fs = size * (i === 0 ? 0.2 : 0.34)
  return (
    <Blur id={`disc${i}`} vx={vx} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }}>
      <div style={{ width: size, height: size, borderRadius: '50%', background: token.bg, color: token.ink, display: 'grid', placeItems: 'center', font: `600 ${fs}px/1 ${FONT.body}` }}>
        {token.body}
      </div>
    </Blur>
  )
}

function Stack({ frame }: { frame: number }) {
  // before the cut: big discs stacking in from the left towards the top-left card, each a few frames behind the last
  const lead = (fr: number) => keys(fr, [[f(8.4), -0.2], [f(8.5), 0.05], [f(8.72), 0.32]], ease.settle)
  return (
    <>
      {TOKENS.map((t, i) => {
        const delay = i * 3
        const p = lead(frame - delay)
        const p0 = lead(frame - delay - 1)
        const size = (i === 0 ? 445 : 380 - i * 18)
        const x = px(-12 + p * 90) - i * 40
        const y = py(26 + i * 2.2)
        return <Disc key={i} token={t} size={size} x={x} y={y} vx={px((p - p0) * 90)} i={i} />
      }).reverse() /* the leader on top */}
    </>
  )
}

function Path({ frame }: { frame: number }) {
  const lead = (fr: number) => keys(fr, [[CUT, 0.14], [f(8.85), 0.42], [f(9.0), 0.72], [f(9.2), 1.08], [f(9.35), 1.52]], ease.linear)
  const size = keys(frame, [[CUT, 260], [CUT + 5, 160]], ease.settle)
  return (
    <>
      {TOKENS.map((t, i) => {
        const u = lead(frame) - i * SPACING
        if (u > 1.02 || u < -0.02) return null
        const [x, y] = PATH(u)
        const [x0] = PATH(lead(frame - 1) - i * SPACING)
        return <Disc key={i} token={t} size={size} x={x} y={y} vx={x - x0} i={i} />
      }).reverse()}
    </>
  )
}

function Wordmark({ frame }: { frame: number }) {
  if (frame < f(8.95)) return null
  const ink = colour(frame, f(9.15), f(9.35), C.blue, C.ink)
  const s = tw(frame, f(8.95), f(9.35), 0.94, 1, ease.settle)
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
      <span style={{ font: `400 104px/1 ${FONT.mark}`, color: ink, transform: `scale(${s})`, whiteSpace: 'nowrap' }}>RuleBreaker</span>
    </div>
  )
}

export function Trail({ frame }: { frame: number }) {
  const white = frame >= CUT
  return (
    <div style={{ position: 'absolute', inset: 0, background: white ? C.white : 'transparent', overflow: 'hidden' }}>
      <Wordmark frame={frame} />
      {white ? frame < f(9.4) && <Path frame={frame} /> : <Stack frame={frame} />}
    </div>
  )
}

