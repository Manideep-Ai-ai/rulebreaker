// Scenes 04–05 (1.900–4.100 s): the money lost, ₹19,000, arrives oversized, splits glyph by glyph over stepped blue
// blocks that soften to white, then settles as a row. The four moves of the real attack pop in as pills, a cursor
// clicks the last one (the return), it turns red and ripples, and paper rising from below carries it all away.
import { measureText } from '@remotion/layout-utils'
import { C, FONT, H, RUN, TRACK, W, f, px, py } from '../config'
import { colour, ease, keys, popScale, tw } from '../anim'
import { Blur } from '../shared'

const GLYPHS = ['₹', '1', '9', ',', '0', '0', '0']
const START = f(1.9)

function glyphWidths(fs: number) {
  return GLYPHS.map((g) => measureText({ text: g, fontFamily: 'DM Sans', fontWeight: 500, fontSize: fs, letterSpacing: TRACK.lg }).width)
}

/** Centre x of each glyph when the amount is set as one word at this size, centred on cx. */
function packed(fs: number, cx: number) {
  const w = glyphWidths(fs)
  const total = w.reduce((a, b) => a + b, 0)
  let x = cx - total / 2
  return w.map((wi) => {
    const c = x + wi / 2
    x += wi
    return c
  })
}

const fit83 = () => (0.83 * W) / (glyphWidths(100).reduce((a, b) => a + b, 0) / 100)
const EVEN = GLYPHS.map((_, i) => px(11 + (i * 78) / (GLYPHS.length - 1))) // spread across 11%..89%

/** How far the whole composition has been carried up by the rising paper. */
export const lift = (frame: number) => keys(frame, [[f(3.6), 0], [f(4.1), -820]], ease.sharp)

function Blocks({ frame }: { frame: number }) {
  if (frame < f(2.28) || frame > f(2.8)) return null
  const fill = keys(frame, [[f(2.3), 0], [f(2.4), 0.25], [f(2.6), 0.75], [f(2.72), 1]], ease.linear)
  const tone = fill < 0.5 ? colour(frame, f(2.3), f(2.6), C.blue, C.bluePale) : colour(frame, f(2.6), f(2.75), C.bluePale, C.white)
  const colW = W / GLYPHS.length
  return (
    <>
      {GLYPHS.map((_, i) => {
        const from = f(2.3) + i * 1.5
        const tall = keys(frame, [[from, 0], [from + 7, py(74)], [f(2.6), py(112)]], ease.in)
        const fromTop = i % 2 === 0
        const step = (i % 3) * py(4) // an irregular stepped skyline
        const width = colW * tw(frame, from, f(2.6), 0.78, 1.12 + fill * 0.2, ease.smooth)
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: EVEN[i] - width / 2,
              width,
              height: tall,
              top: fromTop ? -py(4) + step : undefined,
              bottom: fromTop ? undefined : -py(4) + step,
              background: tone,
            }}
          />
        )
      })}
    </>
  )
}

function Glyphs({ frame }: { frame: number }) {
  const big = fit83()
  const fs = keys(frame, [[START, 700], [f(2.2), big], [f(2.3), big * 0.82], [f(2.4), big * 0.5], [f(2.6), big * 0.4], [f(2.8), 170]], ease.smooth)
  // starts shifted so ₹ sits centre-left and the end is cropped, as the spec's "$347" enters
  const shift = keys(frame, [[START, 760], [f(2.0), 420], [f(2.2), 0]], ease.settle)
  const spread = keys(frame, [[f(2.2), 0], [f(2.4), 0.8], [f(2.6), 1], [f(2.72), 1], [f(2.85), 0]], ease.smooth)
  const home = packed(fs, W / 2 + shift)
  const y = H / 2 + lift(frame)
  return (
    <>
      {GLYPHS.map((g, i) => {
        // each glyph lands a frame after the one before it, so they read as separate objects
        const lag = keys(frame, [[START + i, 1], [START + i + 8, 0]], ease.in)
        const x = home[i] + (EVEN[i] - home[i]) * spread + lag * 260
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: 'translate(-50%, -54%)',
              font: `500 ${fs}px/1 ${FONT.body}`,
              letterSpacing: TRACK.lg,
              color: C.red,
              whiteSpace: 'pre',
            }}
          >
            {g}
          </div>
        )
      })}
    </>
  )
}

// ---- 05: the four moves of the real attack ----------------------------------------------------------------------

const PILLS = [
  { x: 31, y: 35 },
  { x: 44, y: 63 },
  { x: 57, y: 37 },
  { x: 73, y: 61 },
]
const CLICK = f(3.5)

function Pill({ frame, i }: { frame: number; i: number }) {
  const start = f(2.76) + i * 4
  if (frame < start) return null
  const enter = popScale(frame, start)
  const last = i === 3
  const hover = last ? tw(frame, f(3.17), f(3.27), 1, 1.1, ease.settle) : 1
  const press = last ? keys(frame, [[CLICK, 1], [CLICK + 3, 0.92], [CLICK + 8, 1.03], [CLICK + 14, 1]], ease.smooth) : 1
  const settle = last ? tw(frame, CLICK + 6, CLICK + 18, 1, 1 / 1.1, ease.settle) : 1 // back to its own size after the click
  const gap = last && frame >= CLICK + 2
  const { x, y } = PILLS[i]
  return (
    <div
      style={{
        position: 'absolute',
        left: px(x),
        top: py(y) + lift(frame),
        transform: `translate(-50%, -50%) scale(${enter * hover * press * settle})`,
      }}
    >
      <Blur id={`pill${i}`} vy={(1 - Math.min(enter, 1)) * 40}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            height: 104,
            padding: '0 36px 0 20px',
            borderRadius: 52,
            background: gap ? C.red : `linear-gradient(180deg, ${C.greenSoft}, ${C.mint})`,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: gap ? C.white : C.ink,
              color: gap ? C.red : C.white,
              font: `600 30px/1 ${FONT.body}`,
            }}
          >
            {i + 1}
          </span>
          <span style={{ font: `600 42px/1 ${FONT.body}`, letterSpacing: TRACK.ui, color: gap ? C.white : C.ink }}>{RUN.moves[i]}</span>
        </div>
      </Blur>
      {last && <Ripples frame={frame} />}
    </div>
  )
}

/** Two capsule outlines that follow the pill's shape outwards after the click. */
function Ripples({ frame }: { frame: number }) {
  const start = f(3.7)
  if (frame < start) return null
  return (
    <>
      {[0, 6].map((d, k) => {
        const t = tw(frame, start + d, start + d + 26, 0, 1, ease.settle)
        if (t <= 0) return null
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 52,
              border: `${6 - k * 2}px solid ${k ? C.mint : C.red}`,
              opacity: (1 - t) * 0.6,
              transform: `scale(${1 + t * (0.3 + k * 0.25)})`,
            }}
          />
        )
      })}
    </>
  )
}

function Cursor({ frame }: { frame: number }) {
  if (frame < f(2.8)) return null
  // x and y ease differently, so the cursor travels a curve, not a straight line
  const x = keys(frame, [[f(2.8), px(-4)], [f(3.0), px(45)], [f(3.22), px(77)], [f(3.6), px(77.5)], [f(3.9), px(80)]], ease.settle)
  const y = keys(frame, [[f(2.8), py(14)], [f(3.0), py(68)], [f(3.22), py(64)], [f(3.6), py(64)], [f(3.9), py(60)]], ease.smooth)
  const pressed = frame >= CLICK && frame < CLICK + 6 ? 0.88 : 1
  return (
    <svg
      width="54"
      height="76"
      viewBox="0 0 18 25"
      style={{ position: 'absolute', left: x, top: y + lift(frame), transform: `scale(${pressed})`, transformOrigin: '0 0' }}
    >
      <path d="M1 1 L1 20 L6 15.5 L9.4 23 L12.4 21.7 L9.1 14.4 L15.6 14.4 Z" fill={C.white} stroke="#000" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  )
}

export function Amount({ frame }: { frame: number }) {
  return (
    <>
      <Blocks frame={frame} />
      <Glyphs frame={frame} />
      {PILLS.map((_, i) => (
        <Pill key={i} frame={frame} i={i} />
      ))}
      <Cursor frame={frame} />
    </>
  )
}
