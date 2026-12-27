// Scenes 01–03 (0.000–2.100 s): the navy hourglass folds into two ribbons, the ribbons open into a starburst while
// "rule" and "breaker" fly in and join, the word zooms and splits, and "finds pricing gaps" is left behind it with
// two number tickers. White wipes then squeeze the blue to the left, and only the vertical ticker survives.
import { measureText } from '@remotion/layout-utils'
import { C, FONT, H, TRACK, W, f, px, py } from '../config'
import { colour, ease, hash, keys, seeded, tw } from '../anim'
import { Blur } from '../shared'

const CX = W / 2
const CY = H / 2

// ---- 01: the hourglass -----------------------------------------------------------------------------------------

const HOURGLASS_FROM: [number, number][] = [[7.5, 0], [92.5, 0], [81.4, 50], [92.5, 100], [7.5, 100], [18.6, 50]]
const HOURGLASS_TO: [number, number][] = [[41.5, 0], [58.5, 0], [50.4, 50], [58.5, 100], [41.5, 100], [49.6, 50]]

function Hourglass({ frame }: { frame: number }) {
  if (frame > 13) return null
  const t = tw(frame, 0, 12, 0, 1, ease.smooth)
  const pts = HOURGLASS_FROM.map(([x, y], i) => `${px(x + (HOURGLASS_TO[i][0] - x) * t)},${py(y)}`).join(' ')
  const end = colour(frame, 1, 12, C.ink, C.white)
  const mid = colour(frame, 1, 12, C.ink, C.blue)
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={end} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={end} />
        </linearGradient>
      </defs>
      <polygon points={pts} fill="url(#hg)" />
      {/* the seam where the two halves fold */}
      <rect x={0} y={CY - 1.5} width={W} height={3} fill={C.white} opacity={tw(frame, 2, 8, 0, 0.9)} />
    </svg>
  )
}

// ---- 02: the starburst -----------------------------------------------------------------------------------------

type Arm = { a: number; len: number; w0: number; w1: number; speed: number; at: number }
// the first two are the hourglass halves; the rest unfold from the joint, each turning at its own speed
const ARMS: Arm[] = [
  { a: 0, len: 1, w0: 70, w1: 230, speed: 1, at: 12 },
  { a: 180, len: 1, w0: 70, w1: 230, speed: 1, at: 12 },
  { a: 50, len: 0.84, w0: 56, w1: 176, speed: 1.22, at: 15 },
  { a: 230, len: 0.88, w0: 56, w1: 186, speed: 1.18, at: 16 },
  { a: 104, len: 0.72, w0: 46, w1: 150, speed: 0.86, at: 19 },
  { a: 284, len: 0.76, w0: 46, w1: 142, speed: 0.9, at: 20 },
  { a: 148, len: 0.62, w0: 36, w1: 120, speed: 1.4, at: 23 },
  { a: 328, len: 0.66, w0: 36, w1: 112, speed: 1.34, at: 24 },
]

function Starburst({ frame }: { frame: number }) {
  if (frame < 12 || frame > f(1.95)) return null
  const spin = keys(frame, [[12, 0], [f(0.55), 38], [f(0.85), 74], [f(1.2), 122], [f(1.95), 176]], ease.linear)
  const scale = keys(frame, [[12, 1], [f(0.55), 1.06], [f(0.85), 1.32], [f(1.0), 2.2], [f(1.17), 3.5], [f(1.95), 4.3]], ease.smooth)
  const core = colour(frame, f(1.02), f(1.28), C.blue, C.inkMid) // darkens so the white line reads on it
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="arm" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={core} />
          <stop offset="0.38" stopColor={core} />
          <stop offset="1" stopColor={C.white} />
        </linearGradient>
      </defs>
      <g transform={`translate(${CX} ${CY}) scale(${scale})`}>
        {ARMS.map((arm, i) => {
          const grow = i < 2 ? 1 : tw(frame, arm.at, arm.at + 10, 0, 1, ease.in)
          if (grow <= 0) return null
          // the two halves start as the hourglass's triangles (a point at the joint) and widen into ribbons
          const w0 = i < 2 ? tw(frame, 12, 30, 6, arm.w0, ease.settle) : arm.w0
          const w1 = i < 2 ? tw(frame, 12, 30, 326, arm.w1, ease.settle) : arm.w1
          const L = 540 * arm.len * grow
          const angle = arm.a + spin * arm.speed
          return (
            <polygon
              key={i}
              points={`${-w0 / 2},0 ${w0 / 2},0 ${w1 / 2},${-L} ${-w1 / 2},${-L}`}
              fill="url(#arm)"
              transform={`rotate(${angle})`}
            />
          )
        })}
      </g>
    </svg>
  )
}

// ---- 02: "rule" + "breaker" ------------------------------------------------------------------------------------

const WORD = { family: 'DM Sans', weight: 500 }

function size(text: string, fontSize: number) {
  return measureText({ text, fontFamily: WORD.family, fontWeight: WORD.weight, fontSize, letterSpacing: TRACK.xl }).width
}

/** Font size that makes "rulebreaker" this share of the canvas width. */
function fitWord(share: number) {
  return (share * W) / (size('rulebreaker', 100) / 100)
}

function Word({ frame }: { frame: number }) {
  if (frame > f(1.55)) return null
  const fs = keys(frame, [[0, 190], [12, 190], [f(0.4), 150], [f(0.55), fitWord(0.34)], [f(0.8), fitWord(0.4)], [f(1.0), fitWord(0.71)], [f(1.17), fitWord(0.89)], [f(1.3), fitWord(0.94)]], ease.smooth)
  // where each half sits at 0.2 s: "rule" centred on x13%, "breaker" on x86%, measured at 190 px
  const r = size('rule', 190)
  const b = size('breaker', 190)
  const left = CX - (r + b) / 2
  const inL = left + r / 2 - px(13)
  const inR = px(86) - (left + r + b / 2)
  const sepAt = (fr: number, which: 'L' | 'R') => {
    const at12 = which === 'L' ? inL : inR
    return keys(fr, [[0, at12 + 1300], [12, at12], [f(0.4), 26], [f(0.5), -4], [f(0.55), 0], [f(1.2), 0], [f(1.5), 1900]], ease.smooth)
  }
  const sepL = sepAt(frame, 'L')
  const sepR = sepAt(frame, 'R')
  const vL = sepL - sepAt(frame - 1, 'L')
  const vR = sepR - sepAt(frame - 1, 'R')
  const ink = colour(frame, f(0.4), f(0.5), C.blue, C.ink)
  const text = { font: `500 ${fs}px/1 ${FONT.body}`, letterSpacing: TRACK.xl, color: ink, whiteSpace: 'nowrap' as const }
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Blur id="wl" vx={vL}>
        <span style={{ ...text, display: 'inline-block', transform: `translateX(${-sepL}px)` }}>rule</span>
      </Blur>
      <Blur id="wr" vx={vR}>
        <span style={{ ...text, display: 'inline-block', transform: `translateX(${sepR}px)` }}>breaker</span>
      </Blur>
    </div>
  )
}

// ---- 03: "finds pricing gaps", revealed in the gap the split word opens ----------------------------------------

function Tagline({ frame }: { frame: number }) {
  if (frame < f(1.2) || frame > f(1.95)) return null
  const open = keys(frame, [[f(1.2), 0], [f(1.42), 50]], ease.sharp) // % of the width shown either side of centre
  const rise = tw(frame, f(1.2), f(1.45), 18, 0, ease.settle)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        clipPath: `inset(0 ${50 - open}% 0 ${50 - open}%)`,
      }}
    >
      <span style={{ font: `600 90px/1 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.white, transform: `translateY(${rise}px)`, whiteSpace: 'nowrap' }}>
        finds pricing gaps
      </span>
    </div>
  )
}

// ---- 03: number tickers and small squares ----------------------------------------------------------------------

const TICKS = ['₹6,00,000', '−8%', '₹15,000', '−₹5,50,000', '80%', '₹19,000', '30d', '−5%', '₹48,000', '+3%']

function TickerA({ frame }: { frame: number }) {
  if (frame < f(1.22) || frame > f(2.1)) return null
  const reach = keys(frame, [[f(1.22), 0], [f(1.36), py(40)], [f(1.98), py(40)], [f(2.1), 0]], ease.in)
  const roll = (frame * 17) % (TICKS.length * 96)
  return (
    <div
      style={{
        position: 'absolute',
        left: px(12),
        top: 0,
        width: px(15),
        height: reach,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, rgba(43,74,115,0.92), rgba(127,163,199,0.55))',
      }}
    >
      <div style={{ transform: `translateY(${-roll}px)` }}>
        {[...TICKS, ...TICKS, ...TICKS].map((t, i) => (
          <div
            key={i}
            style={{
              height: 96,
              display: 'grid',
              placeItems: 'center',
              font: `600 62px/1 ${FONT.body}`,
              letterSpacing: TRACK.sm,
              color: C.white,
              // every third one mirrored, every fifth upside down: a machine counting, not a list to read
              transform: `${i % 3 === 2 ? 'scaleX(-1)' : ''} ${i % 5 === 4 ? 'scaleY(-1)' : ''}`,
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </div>
  )
}

function TickerB({ frame }: { frame: number }) {
  if (frame < f(1.24) || frame > f(1.9)) return null
  const reach = tw(frame, f(1.24), f(1.38), 0, W - px(60), ease.in)
  const roll = (frame * 23) % 1400
  return (
    <div
      style={{
        position: 'absolute',
        right: 0,
        top: py(62),
        width: reach,
        height: py(13),
        overflow: 'hidden',
        background: 'linear-gradient(90deg, rgba(43,74,115,0.85), rgba(255,255,255,0.35))',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <div style={{ display: 'flex', gap: 56, transform: `translateX(${-roll}px)`, whiteSpace: 'nowrap' }}>
        {[...TICKS, ...TICKS, ...TICKS].map((t, i) => (
          <span key={i} style={{ font: `600 84px/1 ${FONT.body}`, letterSpacing: TRACK.sm, color: C.white }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

function Squares({ frame }: { frame: number }) {
  if (frame < f(1.3) || frame > f(1.85)) return null
  const rand = seeded(47)
  const homes = Array.from({ length: 7 }, () => ({ x: px(10 + rand() * 80), y: py(8 + rand() * 80), s: 20 + rand() * 38 }))
  return (
    <>
      {homes.map((h, i) => {
        // a short sharp hop every 6 frames, to a new seeded spot near home
        const k = Math.floor((frame + i * 2) / 6)
        const t = ease.in(((frame + i * 2) % 6) / 4 > 1 ? 1 : ((frame + i * 2) % 6) / 4)
        const at = (n: number) => ({ x: h.x + (hash(i, n) - 0.5) * 160, y: h.y + (hash(i + 31, n) - 0.5) * 120 })
        const a = at(k - 1)
        const b = at(k)
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: a.x + (b.x - a.x) * t, top: a.y + (b.y - a.y) * t, width: h.s, height: h.s, background: C.white }}
          />
        )
      })}
    </>
  )
}

// ---- 03: white wipes squeeze the blue to the left ---------------------------------------------------------------

function Wipes({ frame }: { frame: number }) {
  if (frame < f(1.6)) return null
  const rightEdge = keys(frame, [[f(1.6), W + 260], [f(1.8), CX], [f(1.94), 150]], ease.smooth)
  const leftEdge = keys(frame, [[f(1.66), -260], [f(1.94), 160]], ease.smooth)
  const slant = 180
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <polygon points={`${rightEdge},0 ${W + 400},0 ${W + 400},${H} ${rightEdge - slant},${H}`} fill={C.white} />
      <polygon points={`-400,0 ${leftEdge + slant},0 ${leftEdge},${H} -400,${H}`} fill={C.white} />
    </svg>
  )
}

export function Opening({ frame }: { frame: number }) {
  return (
    <>
      <Hourglass frame={frame} />
      <Starburst frame={frame} />
      <Tagline frame={frame} />
      <TickerB frame={frame} />
      <Squares frame={frame} />
      <Wipes frame={frame} />
      <Word frame={frame} />
      {/* the vertical ticker outlives the wipes and hands over to the amount */}
      <TickerA frame={frame} />
    </>
  )
}
