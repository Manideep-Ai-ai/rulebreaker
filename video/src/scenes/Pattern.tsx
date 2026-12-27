// Scene 08 (6.200–7.050 s): a full-screen pattern of navy capsules and arrow circles in five rows, rows sliding
// in alternate directions. Capsules start as scrambled digits and resolve into ₹ % − + ↩. Three capsules carry the
// three things RuleBreaker does: read, attack, fix. From 6.9 s a navy frame rises and strips replace the pattern.
import { C, FONT, H, TRACK, f, px } from '../config'
import { ease, hash, tw } from '../anim'

const CAP_W = 580
const CAP_H = 200
const DOT = 200
const GAP_X = 38
const GAP_Y = 14
const UNIT = CAP_W + GAP_X + DOT + GAP_X // capsule, circle; repeated twice per motif
const SYMBOLS = ['₹', '%', '−', '+', '↩']
const ROW_Y = (r: number) => (H - (5 * CAP_H + 4 * GAP_Y)) / 2 + r * (CAP_H + GAP_Y)

// the featured capsule in a row, and where its centre must be at 6.6 s
const FEATURE: Record<number, { word: string; x: number }> = {
  1: { word: 'read', x: px(39) },
  2: { word: 'attack', x: px(60) },
  3: { word: 'fix', x: px(47) },
}
const READ_AT = f(6.6)
const SPEED = [5, -6, 4.5, -5.5, 6] // px per frame; rows 1, 3, 5 right, rows 2, 4 left

function Arrow({ dir }: { dir: number }) {
  return (
    <svg width="96" height="96" viewBox="0 0 24 24" style={{ transform: `rotate(${dir}deg)` }}>
      <path d="M12 20 V4 M5.5 10.5 L12 4 L18.5 10.5" fill="none" stroke={C.white} strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  )
}

function Capsule({ frame, r, k, word }: { frame: number; r: number; k: number; word?: string }) {
  const resolved = frame >= f(6.32) + ((r * 3 + k) % 5)
  const glyphs = Array.from({ length: 5 }, (_, i) =>
    resolved ? SYMBOLS[(i + r + k) % SYMBOLS.length] : String(Math.floor(hash(r * 50 + k * 7 + i, frame) * 10)),
  )
  return (
    <div style={{ width: CAP_W, height: CAP_H, borderRadius: CAP_H / 2, background: C.ink, display: 'flex', alignItems: 'center', justifyContent: word ? 'center' : 'space-evenly', flex: 'none' }}>
      {word ? (
        <span style={{ font: `500 116px/1 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.white, transform: 'translateY(-4px)' }}>{word}</span>
      ) : (
        glyphs.map((g, i) => (
          <span key={i} style={{ font: `500 65px/1 ${FONT.body}`, color: C.white, width: 70, textAlign: 'center' }}>{g}</span>
        ))
      )}
    </div>
  )
}

function Circle({ frame, r, k }: { frame: number; r: number; k: number }) {
  // turns in 90° steps, each circle on its own beat
  const beat = 9
  const n = Math.floor((frame + (r * 5 + k * 3)) / beat)
  const t = ease.in(Math.min(((frame + (r * 5 + k * 3)) % beat) / 5, 1))
  const base = (Math.floor(hash(r, k) * 4)) * 90
  const dir = base + (n - 1) * 90 + t * 90
  return (
    <div style={{ width: DOT, height: DOT, borderRadius: '50%', background: C.ink, display: 'grid', placeItems: 'center', flex: 'none' }}>
      <Arrow dir={dir} />
    </div>
  )
}

function Row({ frame, r }: { frame: number; r: number }) {
  const feature = FEATURE[r]
  // place the row so the featured capsule is centred on its x at 6.6 s, then keep sliding
  const featuredIndex = 4 // the fifth capsule in the row carries the word
  const featureLeft = featuredIndex * UNIT
  const anchor = feature ? feature.x - CAP_W / 2 - featureLeft : -((r * 260) % (UNIT / 2)) - UNIT - 2 * UNIT
  const x = anchor + SPEED[r] * (frame - READ_AT)
  const items = 12
  return (
    <div style={{ position: 'absolute', top: ROW_Y(r), left: 0, display: 'flex', gap: GAP_X, transform: `translateX(${x}px)` }}>
      {Array.from({ length: items }, (_, k) => (
        <div key={k} style={{ display: 'flex', gap: GAP_X }}>
          <Capsule frame={frame} r={r} k={k} word={feature && k === featuredIndex ? feature.word : undefined} />
          <Circle frame={frame} r={r} k={k} />
        </div>
      ))}
    </div>
  )
}

export function Pattern({ frame }: { frame: number }) {
  // the strips rise over this from 6.9 s (Strips.tsx), so the pattern itself only has to keep moving
  return (
    <div style={{ position: 'absolute', inset: 0, background: C.white, overflow: 'hidden' }}>
      {[0, 1, 2, 3, 4].map((r) => (
        <Row key={r} frame={frame} r={r} />
      ))}
      {/* the first frames: the whole pattern snaps in, a beat of scrambled digits before the symbols land */}
      <div style={{ position: 'absolute', inset: 0, background: C.white, opacity: tw(frame, f(6.2), f(6.23), 1, 0, ease.linear) }} />
    </div>
  )
}

