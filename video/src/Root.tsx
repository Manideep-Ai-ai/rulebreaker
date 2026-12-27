import { Composition } from 'remotion'
import { Commercial } from './Commercial'
import { FPS, FRAMES, H, W } from './config'
import './shared'

/** The same film drawn at half size: quicker to scrub and to render while checking timing. */
function Preview() {
  return (
    <div style={{ position: 'relative', width: W, height: H, transform: 'scale(0.5)', transformOrigin: '0 0' }}>
      <Commercial />
    </div>
  )
}

export function Root() {
  return (
    <>
      <Composition id="RuleBreakerCommercial" component={Commercial} durationInFrames={FRAMES} fps={FPS} width={W} height={H} />
      <Composition id="Preview" component={Preview} durationInFrames={FRAMES} fps={FPS} width={W / 2} height={H / 2} />
    </>
  )
}
