// Scene 07 (5.600–6.200 s): on white, the RuleBreaker coin lands: 25 px to about 10% of the width on a spring,
// a little turn on Z and Y, a few pixels of drift to the right, then a hard cut to the pattern.
import { spring } from 'remotion'
import { C, FPS, H, W, f } from '../config'
import { SPRING, keys, ease } from '../anim'
import { Coin } from '../shared'

export function Mark({ frame }: { frame: number }) {
  const land = f(5.6)
  const grow = spring({ frame: frame - land, fps: FPS, config: SPRING })
  const size = 25 + (keys(frame, [[land, 0], [f(5.8), 0.92], [f(6.0), 1]], ease.settle) * 167) * Math.min(grow * 1.04, 1.04)
  const turnY = keys(frame, [[land, -0.9], [f(5.85), 0.18], [f(6.05), 0]], ease.settle)
  const turnZ = keys(frame, [[land, -0.35], [f(5.9), 0.05], [f(6.1), 0]], ease.settle)
  const drift = keys(frame, [[f(5.85), 0], [f(6.1), 6]], ease.settle)
  return (
    <div style={{ position: 'absolute', inset: 0, background: frame >= f(5.62) ? C.white : 'transparent' }}>
      <Coin size={size} turnY={turnY} turnZ={turnZ} thickness={size * 0.08} x={W / 2 + drift} y={H / 2} />
    </div>
  )
}
