// The film's fixed numbers: size, timing, colours, type. Everything else reads these.

export const FPS = 60
export const W = 1920
export const H = 1080
export const DURATION_S = 10.7
export const FRAMES = Math.round(DURATION_S * FPS) // 642: frames 0 to 641

/** Seconds to the nearest frame. */
export const f = (seconds: number) => Math.round(seconds * FPS)
/** Percent of the canvas to pixels. */
export const px = (pct: number) => (pct / 100) * W
export const py = (pct: number) => (pct / 100) * H

// RuleBreaker's own palette (the site's tokens), standing in for the spec's fintech blues.
export const C = {
  white: '#FFFFFF',
  ink: '#1C2B44', // navy: the dominant colour, as the spec's primary blue
  inkDeep: '#0F1A2B', // the coin's edge
  inkMid: '#2B4A73', // the starburst behind white type
  blue: '#7FA3C7',
  bluePale: '#DCE6F1',
  green: '#3F6B4F',
  greenSoft: '#CFE3D3',
  mint: '#A9D1B2',
  cream: '#F6F0E2',
  paper: '#FBF8F1',
  red: '#B3261E', // only for money lost and the gap
  grey: '#EEF1F4',
  line: '#C9D1DB',
  muted: '#5B6676',
} as const

export const FONT = {
  body: '"DM Sans", sans-serif',
  mono: '"IBM Plex Mono", monospace',
  mark: '"Alfa Slab One", serif',
} as const

export const TRACK = { xl: '-0.055em', lg: '-0.045em', ui: '-0.035em', sm: '-0.025em' } as const

// One timeline for the whole film. Scenes overlap on purpose: each one hands its objects to the next.
export const T = {
  opening: { from: f(0), to: f(2.1) }, // fold, starburst, "rulebreaker", "finds pricing gaps", tickers
  amount: { from: f(1.9), to: f(4.1) }, // ₹19,000, the four moves, the cursor
  paper: { from: f(3.6), to: f(5.65) }, // the paper rises; "python checks every rupee"
  mark: { from: f(5.55), to: f(6.2) }, // the RuleBreaker coin
  pattern: { from: f(6.2), to: f(7.05) }, // read · attack · fix
  strips: { from: f(6.9), to: f(7.55) }, // the five steps as strips; the wall fills the screen
  dashboard: { from: f(7.5), to: f(8.75) }, // four cards; "Pricing rules, tested"
  trail: { from: f(8.4), to: f(9.4) }, // the tries travel along a curve
  outro: { from: f(8.95), to: FRAMES }, // the wordmark holds to the last frame
} as const

/** The real run behind every number in the film: runs/408adf46f1e7.json. */
export const RUN = {
  lost: 19000,
  moves: ['Order ₹6,00,000', 'Bulk discount 8%', 'Free transport', 'Return ₹5,50,000'],
  agentTry: 1,
  randomTry: 2,
  maxTries: 15,
} as const
