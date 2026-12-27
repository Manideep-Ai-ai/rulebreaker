// Scene 10 (7.500–8.750 s): navy rises from the bottom; four white cards from the app's world arrive oversized,
// settle, then move to the corners to open a band through the middle for "Pricing rules, tested".
// The counters keep running the whole time.
import type { ReactNode } from 'react'
import { C, FONT, H, RUN, TRACK, f, px, py } from '../config'
import { SPRING_FAST, ease, keys, pop, rupees, tw } from '../anim'

type Rect = { x0: number; x1: number; y0: number; y1: number } // in % of the canvas

// where each card ends up (the spec's boundaries), and where it sits while oversized
const FINAL: Rect[] = [
  { x0: 6, x1: 37, y0: 5, y1: 39 },
  { x0: 63, x1: 89, y0: 7, y1: 36 },
  { x0: 12, x1: 41, y0: 60, y1: 93 },
  { x0: 61, x1: 89, y0: 60, y1: 106 },
]
const BIG: Rect[] = [
  { x0: 1, x1: 49, y0: 2, y1: 50 },
  { x0: 51, x1: 99, y0: 3, y1: 49 },
  { x0: 2, x1: 48.5, y0: 51, y1: 99 },
  { x0: 51.5, x1: 99, y0: 51, y1: 110 },
]
const MOVE = [f(7.85), f(8.2)] as const

const money = (frame: number) =>
  keys(frame, [[f(7.52), 0], [f(7.6), 2400], [f(7.8), 6100], [f(8.0), 9800], [f(8.25), 13500], [f(8.35), 15200], [f(8.6), 17900], [f(8.7), RUN.lost]], ease.linear)
const tries = (frame: number) =>
  keys(frame, [[f(7.57), 1], [f(7.6), 2], [f(7.8), 4], [f(8.0), 6], [f(8.25), 9], [f(8.35), 10], [f(8.5), 12], [f(8.63), 14], [f(8.7), RUN.maxTries]], ease.linear)

const title = (text: string) => <div style={{ font: `600 52px/1.05 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.ink }}>{text}</div>

function Round({ bg, children, size = 92 }: { bg: string; children: ReactNode; size?: number }) {
  return <div style={{ width: size, height: size, borderRadius: '50%', background: bg, display: 'grid', placeItems: 'center', flex: 'none' }}>{children}</div>
}

function MoneyLost({ frame }: { frame: number }) {
  return (
    <>
      {title('Money lost')}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 34 }}>
        <Round bg="#D5D5D5"><span style={{ font: `500 64px/1 ${FONT.body}`, color: C.white }}>−</span></Round>
        <span style={{ font: `600 92px/1 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.ink, fontVariantNumeric: 'tabular-nums' }}>{rupees(money(frame))}</span>
        <Round bg={C.red}><span style={{ font: `500 64px/1 ${FONT.body}`, color: C.white }}>+</span></Round>
      </div>
    </>
  )
}

function Tries({ frame }: { frame: number }) {
  const n = Math.round(tries(frame))
  const share = (tries(frame) - 1) / (RUN.maxTries - 1)
  return (
    <>
      {title('Tries')}
      <div style={{ marginTop: 20, color: C.ink, display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ font: `600 96px/1 ${FONT.body}`, letterSpacing: TRACK.lg, fontVariantNumeric: 'tabular-nums' }}>{n}</span>
        <span style={{ font: `500 44px/1 ${FONT.body}`, color: C.muted }}>of {RUN.maxTries}</span>
      </div>
      <div style={{ position: 'relative', height: 40, marginTop: 26 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 16, height: 8, borderRadius: 4, background: C.grey }} />
        <div style={{ position: 'absolute', left: 0, width: `${share * 100}%`, top: 16, height: 8, borderRadius: 4, background: C.green }} />
        <div style={{ position: 'absolute', left: `calc(${share * 100}% - 20px)`, top: 0, width: 40, height: 40, borderRadius: '50%', background: C.green }} />
      </div>
    </>
  )
}

/** Who does what in a run: the AI plans the moves, Python does the sums, you approve the fix. */
function SplitTheWork() {
  const who: [string, string, string][] = [
    ['ai', C.mint, C.ink],
    ['py', C.blue, C.ink],
    ['you', C.cream, C.ink],
  ]
  return (
    <>
      {title('Split the work')}
      <div style={{ display: 'flex', gap: 30, marginTop: 34 }}>
        {who.map(([label, bg, ink]) => (
          <div key={label} style={{ position: 'relative' }}>
            <Round bg={bg} size={124}>
              <span style={{ font: `600 46px/1 ${FONT.body}`, letterSpacing: TRACK.ui, color: ink }}>{label}</span>
            </Round>
            <span style={{ position: 'absolute', right: 2, bottom: 4, width: 30, height: 30, borderRadius: '50%', background: C.red, border: `4px solid ${C.white}` }} />
          </div>
        ))}
      </div>
    </>
  )
}

function Rulebook() {
  const blocks: [string, string, string][] = [
    ['8%', '#F2CF95', C.ink],
    ['5%', C.green, C.white],
    ['₹15,000', C.blue, C.ink],
  ]
  return (
    <>
      {title('Rulebook')}
      <div style={{ position: 'relative', height: 300, marginTop: 26 }}>
        {blocks.map(([label, bg, ink], i) => (
          <div
            key={label}
            style={{
              position: 'absolute',
              left: i * 90,
              top: i * 70,
              width: 300,
              height: 150,
              borderRadius: 26,
              background: bg,
              color: ink,
              display: 'flex',
              alignItems: 'center',
              padding: '0 32px',
              font: `600 60px/1 ${FONT.body}`,
              letterSpacing: TRACK.lg,
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </>
  )
}

function Card({ frame, i, children }: { frame: number; i: number; children: ReactNode }) {
  const enterAt = f(7.52) + i * 4
  const t = tw(frame, MOVE[0], MOVE[1], 0, 1, ease.smooth)
  const r = {
    x0: BIG[i].x0 + (FINAL[i].x0 - BIG[i].x0) * t,
    x1: BIG[i].x1 + (FINAL[i].x1 - BIG[i].x1) * t,
    y0: BIG[i].y0 + (FINAL[i].y0 - BIG[i].y0) * t,
    y1: BIG[i].y1 + (FINAL[i].y1 - BIG[i].y1) * t,
  }
  // contents are laid out at the card's final size and scaled with it, so text never reflows mid-move
  const fw = px(FINAL[i].x1 - FINAL[i].x0)
  const s = px(r.x1 - r.x0) / fw
  const rise = (1 - pop(frame, enterAt, SPRING_FAST)) * H
  const settle = keys(frame, [[enterAt + 10, 1.06], [enterAt + 18, 0.985], [enterAt + 26, 1]], ease.smooth) // brief elastic settle
  return (
    <div
      style={{
        position: 'absolute',
        left: px(r.x0),
        top: py(r.y0) + rise,
        width: fw,
        height: py(FINAL[i].y1 - FINAL[i].y0),
        transform: `scale(${s * settle})`,
        transformOrigin: '0 0',
        borderRadius: 45,
        background: C.white,
        padding: '40px 46px',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  )
}

function Headline({ frame }: { frame: number }) {
  const words = ['Pricing', 'rules,', 'tested']
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: py(49), transform: 'translateY(-50%)', display: 'flex', justifyContent: 'center', gap: '0.24em', font: `600 128px/1.1 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.white }}>
      {words.map((w, i) => {
        const at = f(8.1) + i * 2
        const up = tw(frame, at, at + 7, 110, 0, ease.in)
        return (
          <span key={w} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.08em' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${up}%)` }}>{w}</span>
          </span>
        )
      })}
    </div>
  )
}

export function Dashboard({ frame }: { frame: number }) {
  const rise = keys(frame, [[f(7.5), H], [f(7.6), 0]], ease.sharp)
  return (
    <div style={{ position: 'absolute', inset: 0, clipPath: `inset(${rise}px 0 0 0)`, background: C.ink, overflow: 'hidden' }}>
      <Card frame={frame} i={0}><MoneyLost frame={frame} /></Card>
      <Card frame={frame} i={1}><Tries frame={frame} /></Card>
      <Card frame={frame} i={2}><SplitTheWork /></Card>
      <Card frame={frame} i={3}><Rulebook /></Card>
      <Headline frame={frame} />
    </div>
  )
}

