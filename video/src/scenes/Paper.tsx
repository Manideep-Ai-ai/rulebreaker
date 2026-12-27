// Scene 06 (3.600–5.650 s): RuleBreaker's own "sky": the Test page's blue, green and warm gradient rises from below,
// with receipt paper drifting at three depths in place of clouds. Two cards (the rulebook and the real bill) cross
// over while "python / checks / the maths" becomes "python / checks / every rupee". A big sheet of paper then
// sweeps over everything and turns into the white background of the coin.
import { C, FONT, H, TRACK, W, f, px, py } from '../config'
import { colour, ease, hash, keys, tw } from '../anim'
import { Blur } from '../shared'

const SKY = [
  'radial-gradient(75% 60% at 50% 118%, #eeb66a 0%, #f2cf95 30%, rgba(246,226,190,0.85) 52%, rgba(246,226,190,0) 78%)',
  'radial-gradient(85% 80% at 0% 0%, #9fbad8 0%, rgba(159,186,216,0) 65%)',
  'radial-gradient(70% 75% at 100% 10%, #a9c8ae 0%, rgba(169,200,174,0) 62%)',
  C.grey,
].join(', ')

// receipt paper: a torn zig-zag edge top and bottom
const TEETH = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 22px 100%'

function Sheet({ x, y, w, h, rotate, tone = C.paper, lines = 5, opacity = 1 }: { x: number; y: number; w: number; h: number; rotate: number; tone?: string; lines?: number; opacity?: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transform: `rotate(${rotate}deg)`,
        opacity,
        filter: 'drop-shadow(0 10px 24px rgba(28,43,68,0.10))',
      }}
    >
      <div style={{ width: '100%', height: '100%', background: tone, mask: TEETH, padding: `${h * 0.16}px ${w * 0.1}px`, boxSizing: 'border-box' }}>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} style={{ height: Math.max(4, h * 0.03), width: `${55 + hash(w, i) * 40}%`, margin: `${h * 0.05}px 0`, background: 'rgba(28,43,68,0.08)', borderRadius: 2 }} />
        ))}
      </div>
    </div>
  )
}

// the cards trade places: the rulebook goes upper right, the bill goes lower left
const A_FROM = { x: 27, y: 43 }
const A_TO = { x: 78, y: 40 }
const B_FROM = { x: 74, y: 68 }
const B_TO = { x: 30, y: 63 }
const SWAP = [f(4.45), f(4.8)] as const

function cardAt(frame: number, from: { x: number; y: number }, to: { x: number; y: number }, arc: number) {
  const t = tw(frame, SWAP[0], SWAP[1], 0, 1, ease.smooth)
  const x = from.x + (to.x - from.x) * t
  const y = from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * arc // they pass each other on arcs, not a line
  const v = (to.x - from.x) * (tw(frame, SWAP[0], SWAP[1], 0, 1, ease.smooth) - tw(frame - 1, SWAP[0], SWAP[1], 0, 1, ease.smooth))
  return { x: px(x), y: py(y), vx: px(v) }
}

const CARD_W = px(21)
const CARD_H = CARD_W / 1.25

function Rulebook() {
  return (
    <div style={{ width: CARD_W, height: CARD_H, borderRadius: 14, background: C.white, padding: '30px 32px', boxSizing: 'border-box', color: C.ink }}>
      <div style={{ font: `600 34px/1.1 ${FONT.body}`, letterSpacing: TRACK.ui }}>Terms of sale</div>
      <div style={{ marginTop: 22, font: `500 21px/1.55 ${FONT.mono}` }}>
        <div>1. Bulk discount: 8% off</div>
        <div style={{ paddingLeft: 30 }}>orders of ₹5,00,000+</div>
        <div>2. Free transport ₹15,000</div>
        <div>3. Returns within 30 days</div>
      </div>
    </div>
  )
}

function Bill() {
  const row = (label: string, amount: string, strong = false, red = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: strong ? 700 : 500, color: red ? C.red : C.ink }}>
      <span>{label}</span>
      <span>{amount}</span>
    </div>
  )
  return (
    <div style={{ width: CARD_W, height: CARD_H, borderRadius: 14, background: C.paper, padding: '26px 30px', boxSizing: 'border-box', font: `500 21px/1.6 ${FONT.mono}` }}>
      {row('Goods kept', '₹50,000')}
      {row('Bulk discount *', '−₹4,000')}
      {row('Free transport *', '−₹15,000')}
      <div style={{ borderTop: `2px dashed ${C.line}`, margin: '8px 0' }} />
      {row('Profit', '−₹9,000', true)}
      {row('Fair profit', '₹10,000')}
      {row('Money lost', '₹19,000', true, true)}
    </div>
  )
}

// ---- the stacked words ------------------------------------------------------------------------------------------

/** The third line, swapped a few characters at a time: the maths → every rupee. */
function third(frame: number) {
  const steps: [number, string][] = [
    [f(4.5), 'the maths'],
    [f(4.55), 'the m'],
    [f(4.6), 'ma'],
    [f(4.64), 'ev'],
    [f(4.68), 'every r'],
    [f(4.73), 'every ru'],
    [f(4.78), 'every rupee'],
  ]
  let text = steps[0][1]
  for (const [at, t] of steps) if (frame >= at) text = t
  return text
}

function Words({ frame }: { frame: number }) {
  const lines = ['python', 'checks', third(frame)]
  return (
    <div style={{ position: 'absolute', left: px(42), top: py(36), color: C.ink }}>
      {lines.map((line, i) => {
        const at = f(4.15) + i * 3
        const up = tw(frame, at, at + 14, 100, 0, ease.in)
        return (
          <div key={i} style={{ overflow: 'hidden', height: 96 * 0.95 + 8 }}>
            <div style={{ font: `500 96px/0.95 ${FONT.body}`, letterSpacing: TRACK.lg, transform: `translateY(${up}%)`, whiteSpace: 'nowrap' }}>{line}</div>
          </div>
        )
      })}
    </div>
  )
}

// ---- small calculations scattered round the cards (true sums from the bill) -------------------------------------

const SUMS = [
  { text: '6,00,000 − 5,50,000', x: 13, y: 22 },
  { text: '50,000 × 8% = 4,000', x: 56, y: 18 },
  { text: '40,000 + 15,000', x: 86, y: 63 },
  { text: '46,000 − 55,000', x: 12, y: 84 },
  { text: '10,000 − (−9,000)', x: 63, y: 87 },
]

function Sums({ frame }: { frame: number }) {
  return (
    <>
      {SUMS.map((s, i) => {
        const settle = f(4.3) + i * 5
        const text = s.text
          .split('')
          .map((ch, k) => {
            const scrambling = frame < settle || (frame + k * 3 + i) % 23 === 0 // keeps rolling a digit now and then
            return /\d/.test(ch) && scrambling ? String(Math.floor(hash(i * 100 + k, frame) * 10)) : ch
          })
          .join('')
        const drift = Math.sin((frame + i * 20) / 22) * 8
        return (
          <div key={i} style={{ position: 'absolute', left: px(s.x), top: py(s.y) + drift, transform: 'translate(-50%, -50%)', font: `500 30px/1 ${FONT.mono}`, letterSpacing: TRACK.sm, color: 'rgba(28,43,68,0.55)', whiteSpace: 'pre', opacity: tw(frame, f(4.2) + i * 3, f(4.3) + i * 3, 0, 1) }}>
            {text}
          </div>
        )
      })}
    </>
  )
}

export function Paper({ frame }: { frame: number }) {
  const rise = keys(frame, [[f(3.6), H], [f(4.0), H * 0.5], [f(4.2), 0]], ease.smooth)
  const carry = keys(frame, [[f(5.15), 0], [f(5.6), -300]], ease.sharp) // the whole composition drifts up before the wipe
  const a = cardAt(frame, A_FROM, A_TO, -7)
  const b = cardAt(frame, B_FROM, B_TO, 7)
  const cardsIn = tw(frame, f(4.05), f(4.3), H * 0.6, 0, ease.in)
  // the wipe: one big sheet from the lower left that ends up covering the whole frame, paper turning white
  const wipeX = keys(frame, [[f(5.3), -2800], [f(5.6), W / 2]], ease.sharp)
  const wipeY = keys(frame, [[f(5.3), H + 1900], [f(5.6), H / 2]], ease.sharp)
  const wipeTone = colour(frame, f(5.45), f(5.6), C.paper, C.white)
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateY(${rise}px)` }}>
      {/* a torn top edge where the paper meets what it carries away */}
      <div style={{ position: 'absolute', inset: 0, background: SKY, mask: 'conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) 50% / 26px 100%' }} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${carry}px)` }}>
        {/* far sheets drift slowly, near ones fast: the depth the spec gets from clouds */}
        <Sheet x={px(20) + frame * 0.3} y={py(92) + carry * 0.2} w={220} h={120} rotate={-3} opacity={0.75} lines={3} />
        <Sheet x={px(52) - frame * 0.2} y={py(95) + carry * 0.2} w={180} h={100} rotate={4} opacity={0.7} lines={2} />
        <Sheet x={px(116) - tw(frame, f(3.9), f(5.2), 0, px(36), ease.smooth)} y={py(16)} w={640} h={360} rotate={6} lines={6} />
        <Sums frame={frame} />
        <Blur id="cardA" vx={a.vx} style={{ position: 'absolute', left: a.x - CARD_W / 2, top: a.y - CARD_H / 2 + cardsIn }}>
          <Rulebook />
        </Blur>
        <Blur id="cardB" vx={b.vx} style={{ position: 'absolute', left: b.x - CARD_W / 2, top: b.y - CARD_H / 2 + cardsIn }}>
          <Bill />
        </Blur>
        <Words frame={frame} />
        {/* the near sheet, lower left, rises fastest and overlaps the bill's bottom edge */}
        <Sheet x={px(18)} y={py(96) + keys(frame, [[f(3.6), 500], [f(4.4), 0]], ease.settle) + carry * 0.6} w={900} h={300} rotate={-5} lines={4} />
      </div>
      <Sheet x={wipeX} y={wipeY} w={W * 2.4} h={H * 2.4} rotate={-8} tone={wipeTone} lines={0} />
    </div>
  )
}
