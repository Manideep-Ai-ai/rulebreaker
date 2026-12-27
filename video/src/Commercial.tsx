// The whole film on one absolute timeline. Each scene draws only inside its window from config.T, and windows
// overlap, so objects hand over from one scene to the next instead of cutting to black.
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion'
import { C, T } from './config'
import { Opening } from './scenes/Opening'
import { Amount } from './scenes/Amount'
import { Paper } from './scenes/Paper'
import { Mark } from './scenes/Mark'
import { Pattern } from './scenes/Pattern'
import { Strips } from './scenes/Strips'
import { Dashboard } from './scenes/Dashboard'
import { Trail } from './scenes/Trail'

const live = (frame: number, w: { from: number; to: number }) => frame >= w.from && frame < w.to

export function Commercial() {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ background: C.white, overflow: 'hidden' }}>
      {live(frame, T.opening) && <Opening frame={frame} />}
      {live(frame, T.amount) && <Amount frame={frame} />}
      {live(frame, T.paper) && <Paper frame={frame} />}
      {live(frame, T.mark) && <Mark frame={frame} />}
      {live(frame, T.pattern) && <Pattern frame={frame} />}
      {live(frame, T.strips) && <Strips frame={frame} />}
      {live(frame, T.dashboard) && <Dashboard frame={frame} />}
      {(live(frame, T.trail) || live(frame, T.outro)) && <Trail frame={frame} />}
      <Audio src={staticFile('audio/soundtrack.wav')} />
    </AbsoluteFill>
  )
}
