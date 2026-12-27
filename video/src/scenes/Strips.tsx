// Scene 09 (6.900–7.550 s): a navy frame rises over the pattern, holding five sharp horizontal strips, one per step
// of a run: the rule, the path, the bill, the missing rule, the wall. A solid coin turns over the middle strip, then
// the wall strip grows to fill the screen while the others close up sideways.
import type { ReactNode } from 'react'
import { C, FONT, H, RUN, TRACK, W, f, px, py } from '../config'
import { ease, keys, tw } from '../anim'
import { Coin } from '../shared'

const BOX = { x: px(6), y: py(11), w: px(88), h: py(78) }
const STRIP_H = BOX.h / 5
const GROW = [f(7.35), f(7.5)] as const

function Rule({ frame }: { frame: number }) {
  return (
    <Fill bg={C.cream}>
      <span style={{ font: `500 50px/1 ${FONT.mono}`, color: C.ink, whiteSpace: 'nowrap', transform: `translateX(${-frame * 4 + 1700}px)` }}>
        1. Bulk discount: 8% off orders of ₹5,00,000 or more. 2. Free transport: ₹15,000.
      </span>
    </Fill>
  )
}

function Path({ frame }: { frame: number }) {
  return (
    <Fill bg={C.grey}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, transform: `translateX(${frame * 3 - 1300}px)` }}>
        {RUN.moves.map((m, i) => (
          <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <span
              style={{
                padding: '18px 34px',
                borderRadius: 60,
                font: `600 40px/1 ${FONT.body}`,
                letterSpacing: TRACK.ui,
                color: i === 3 ? C.white : C.ink,
                background: i === 3 ? C.red : `linear-gradient(180deg, ${C.greenSoft}, ${C.mint})`,
                whiteSpace: 'nowrap',
              }}
            >
              {m}
            </span>
            {i < 3 && <span style={{ font: `500 44px/1 ${FONT.body}`, color: C.ink }}>→</span>}
          </div>
        ))}
      </div>
    </Fill>
  )
}

function Bill({ frame }: { frame: number }) {
  return (
    <Fill bg={C.paper}>
      <div style={{ display: 'flex', gap: 90, font: `500 60px/1 ${FONT.mono}`, color: C.ink, whiteSpace: 'nowrap', transform: `translateX(${-frame * 2 + 840}px)` }}>
        <span>Profit −₹9,000</span>
        <span>Fair ₹10,000</span>
        <span style={{ color: C.red }}>Lost ₹19,000</span>
      </div>
    </Fill>
  )
}

function Missing({ frame }: { frame: number }) {
  return (
    <Fill bg={C.white}>
      <span style={{ padding: '18px 30px', border: `3px dashed ${C.ink}`, borderRadius: 10, font: `500 44px/1 ${FONT.body}`, letterSpacing: TRACK.ui, color: C.ink, whiteSpace: 'nowrap', transform: `translateX(${frame * 2 - 860}px)` }}>
        Missing rule: recalculate benefits after a return
      </span>
    </Fill>
  )
}

function Wall({ grown }: { grown: number }) {
  return (
    <Fill bg={C.green}>
      {/* bricks: offset courses, drawn with two repeating gradients */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: [
            'linear-gradient(rgba(15,26,43,0.28) 4px, transparent 4px)',
            'linear-gradient(90deg, rgba(15,26,43,0.28) 4px, transparent 4px)',
          ].join(', '),
          backgroundSize: '180px 84px, 180px 168px',
          backgroundPosition: '0 0, 90px 84px',
        }}
      />
      <span style={{ position: 'relative', padding: '16px 34px', borderRadius: 12, background: C.green, font: `600 ${56 + grown * 40}px/1 ${FONT.body}`, letterSpacing: TRACK.lg, color: C.cream, whiteSpace: 'nowrap' }}>
        Gap blocked · ₹0 lost
      </span>
    </Fill>
  )
}

function Fill({ bg, children }: { bg: string; children: ReactNode }) {
  return <div style={{ position: 'absolute', inset: 0, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{children}</div>
}

export function Strips({ frame }: { frame: number }) {
  const rise = keys(frame, [[f(6.9), H], [f(7.05), 0]], ease.sharp) // the navy frame comes up from the bottom
  const grow = tw(frame, GROW[0], GROW[1], 0, 1, ease.smooth)
  const close = tw(frame, GROW[0], GROW[0] + 6, 0, 50, ease.sharp) // the other strips shut towards their middle
  const strips = [Rule, Path, Bill, Missing]
  const coinSize = keys(frame, [[f(7.18), 150], [f(7.35), 300]], ease.settle)
  const coinTurn = keys(frame, [[f(7.18), -1.25], [f(7.35), 0.45], [f(7.5), -0.15]], ease.smooth)
  // the wall strip's rectangle grows from its place in the frame to the whole screen
  const wall = {
    x: BOX.x * (1 - grow),
    y: (BOX.y + 4 * STRIP_H) * (1 - grow),
    w: BOX.w + (W - BOX.w) * grow,
    h: STRIP_H + (H - STRIP_H) * grow,
  }
  return (
    <div style={{ position: 'absolute', inset: 0, clipPath: `inset(${rise}px 0 0 0)`, background: C.ink }}>
      {strips.map((Strip, i) => {
        // bottom strips first; even ones open from the left, odd ones from the right
        const at = f(6.95) + (4 - i) * 2.5
        const open = tw(frame, at, at + 9, 100, 0, ease.in)
        const inset = i % 2 === 0 ? `0 ${open}% 0 0` : `0 0 0 ${open}%`
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: BOX.x,
              top: BOX.y + i * STRIP_H,
              width: BOX.w,
              height: STRIP_H,
              overflow: 'hidden',
              clipPath: grow > 0 ? `inset(0 ${close}% 0 ${close}%)` : `inset(${inset})`,
            }}
          >
            <Strip frame={frame} />
          </div>
        )
      })}
      <div
        style={{
          position: 'absolute',
          left: wall.x,
          top: wall.y,
          width: wall.w,
          height: wall.h,
          overflow: 'hidden',
          clipPath: `inset(0 ${tw(frame, f(6.95), f(6.95) + 9, 100, 0, ease.in)}% 0 0)`,
        }}
      >
        <Wall grown={grow} />
      </div>
      {frame >= f(7.18) && frame < f(7.52) && <Coin size={coinSize} turnY={coinTurn} turnZ={coinTurn * 0.12} thickness={coinSize * 0.1} x={W / 2} y={H / 2} />}
    </div>
  )
}
