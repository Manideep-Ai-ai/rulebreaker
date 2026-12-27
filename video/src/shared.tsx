// Shared pieces: font loading, directional motion blur, the RuleBreaker coin.
import { continueRender, delayRender, staticFile } from 'remotion'
import { loadFont } from '@remotion/fonts'
import type { CSSProperties, ReactNode } from 'react'
import { C, FONT } from './config'

// Every face is local (public/fonts). Each comes in two files: latin, and latin-ext, which holds ₹.
const FACES: [string, string, string][] = [
  ['DM Sans', '400', 'dm-sans-%s-400-normal.woff2'],
  ['DM Sans', '500', 'dm-sans-%s-500-normal.woff2'],
  ['DM Sans', '600', 'dm-sans-%s-600-normal.woff2'],
  ['DM Sans', '700', 'dm-sans-%s-700-normal.woff2'],
  ['IBM Plex Mono', '500', 'ibm-plex-mono-%s-500-normal.woff2'],
  ['Alfa Slab One', '400', 'alfa-slab-one-%s-400-normal.woff2'],
]
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2190-2199, U+2212, U+2215'
const EXT = 'U+0100-024F, U+20A0-20CF'

const waiting = delayRender('Loading fonts')
Promise.all(
  FACES.flatMap(([family, weight, file]) => [
    loadFont({ family, weight, url: staticFile(`fonts/${file.replace('%s', 'latin')}`), unicodeRange: LATIN }),
    loadFont({ family, weight, url: staticFile(`fonts/${file.replace('%s', 'latin-ext')}`), unicodeRange: EXT }),
  ]),
)
  .then(() => document.fonts.ready)
  .then(() => continueRender(waiting))
  .catch((err) => {
    // a missing font must stop the render, never fall back silently
    throw new Error(`Fonts failed to load: ${String(err)}`)
  })

/**
 * Directional motion blur from a velocity in px per frame. Off below 6 px/frame, so settled text stays sharp.
 * SVG's blur is axis-aligned, which suits this film: things move sideways or up and down.
 */
export function Blur({ id, vx = 0, vy = 0, children, style }: { id: string; vx?: number; vy?: number; children: ReactNode; style?: CSSProperties }) {
  const sx = Math.abs(vx) < 6 ? 0 : Math.min(Math.abs(vx) * 0.35, 28)
  const sy = Math.abs(vy) < 6 ? 0 : Math.min(Math.abs(vy) * 0.35, 28)
  if (!sx && !sy) return <div style={style}>{children}</div>
  return (
    <div style={{ ...style, filter: `url(#${id})` }}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={`${sx} ${sy}`} />
        </filter>
      </svg>
      {children}
    </div>
  )
}

/**
 * The RuleBreaker coin: a navy disc with the slab "R". turnY is the turn around the vertical axis (radians);
 * thickness > 0 draws the dark edge so it reads as a solid coin.
 */
export function Coin({ size, turnY = 0, turnZ = 0, thickness = 0, x, y }: { size: number; turnY?: number; turnZ?: number; thickness?: number; x: number; y: number }) {
  const face = Math.max(Math.abs(Math.cos(turnY)), 0.04)
  const side = Math.sin(turnY)
  const edge = thickness * side // how much of the edge shows, and on which side
  const layers = thickness ? Math.max(2, Math.round(Math.abs(edge) / 2)) : 0
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `rotate(${turnZ}rad)` }}>
      {Array.from({ length: layers }, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: -size / 2 + (edge * (i + 1)) / layers,
            top: -size / 2,
            width: size,
            height: size,
            borderRadius: '50%',
            background: C.inkDeep,
            transform: `scaleX(${face})`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: -size / 2,
          top: -size / 2,
          width: size,
          height: size,
          borderRadius: '50%',
          background: C.ink,
          transform: `scaleX(${face})`,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
        }}
      >
        <span style={{ font: `400 ${size * 0.56}px/1 ${FONT.mark}`, color: C.cream, transform: `translateY(${size * 0.02}px)` }}>R</span>
      </div>
    </div>
  )
}

/** Absolute box centred on (x, y). */
export function At({ x, y, children, style }: { x: number; y: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', ...style }}>{children}</div>
  )
}
