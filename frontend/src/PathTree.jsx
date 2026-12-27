import { buildTree, layoutTree, describeMove, formatRupees } from './tree.js'

const COL = 184
const ROW = 92
const TAG_W = 160
const TAG_H = 36
const PAD = 20
const NOTE_H = 70
const DRAW_SECONDS = 0.4

const cx = (n) => PAD + n.x * COL + COL / 2
const cy = (n) => PAD + n.depth * ROW + TAG_H / 2

const OUTCOME_LABEL = {
  rejected: 'Rejected',
  no_gap: 'No gap',
  gap_found: 'Gap found',
  blocked: 'Blocked',
}

/** Timing for edges a try adds: they draw one after another, about 0.4 s per try. */
function drawTimings(edges, tries) {
  const timings = new Map()
  tries.forEach((_, order) => {
    const fresh = edges.filter((e) => e.to.firstTry === order).sort((a, b) => a.to.depth - b.to.depth)
    const dur = DRAW_SECONDS / Math.max(fresh.length, 1)
    fresh.forEach((e, i) => timings.set(e.to.key, { delay: i * dur, dur }))
  })
  return timings
}

/**
 * @param {{ tries: Array<{id:number, moves:string[], status:string, money_lost:number, note:string}>,
 *           revealed: number, phase: string, ruleNumber: number }} props
 */
export default function PathTree({ tries, revealed, phase, ruleNumber, names = {} }) {
  if (tries.length === 0) return <EmptyPaths phase={phase} />

  const { nodes, edges, columns, depth } = layoutTree(buildTree(tries))
  const timings = drawTimings(edges, tries)
  const statusOf = new Map(tries.map((t) => [t.id, t.status]))
  const shown = (n) => n.firstTry < revealed
  const settled = phase === 'attacking' ? revealed - 1 : revealed
  const isSettled = (id) => tries.findIndex((t) => t.id === id) < settled
  const showRed = phase === 'gap'

  const edgeClass = (e) => {
    const live = e.to.tryIds.filter((id) => tries.findIndex((t) => t.id === id) < revealed)
    const winning = live.some((id) => statusOf.get(id) === 'gap_found')
    const blocked = live.some((id) => statusOf.get(id) === 'blocked')
    if (winning) return showRed ? 'edge win' : 'edge live'
    if (blocked) return 'edge live'
    return live.every(isSettled) ? 'edge failed' : 'edge live'
  }

  const width = columns * COL + PAD * 2
  const height = depth * ROW + TAG_H + NOTE_H + PAD * 2

  return (
    <figure className="paths" aria-labelledby="paths-title">
      <figcaption id="paths-title" className="area-label">
        Paths tried <span className="count">{Math.min(revealed, tries.length)} of {tries.length}</span>
      </figcaption>
      <div className="paths-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
          {edges.filter((e) => shown(e.to)).map((e) => {
            const t = timings.get(e.to.key)
            const x1 = cx(e.from)
            const y1 = cy(e.from) + TAG_H / 2
            const x2 = cx(e.to)
            const y2 = cy(e.to) - TAG_H / 2
            const cls = edgeClass(e)
            return (
              <path
                key={e.key}
                className={cls}
                d={`M${x1} ${y1} C${x1} ${y1 + 34}, ${x2} ${y2 - 34}, ${x2} ${y2}`}
                /* ponytail: pathLength drives the draw-on; failed edges are already drawn, so drop it to get px dashes */
                pathLength={cls === 'edge failed' ? undefined : 1}
                style={{ '--delay': `${t.delay}s`, '--dur': `${t.dur}s` }}
              />
            )
          })}
          {nodes.filter(shown).map((n) => {
            const t = timings.get(n.key)
            const style = { '--delay': `${t ? t.delay + t.dur : 0}s` }
            return (
              <foreignObject
                key={n.key}
                x={cx(n) - TAG_W / 2}
                y={cy(n) - TAG_H / 2}
                width={TAG_W}
                height={n.outcome ? TAG_H + NOTE_H : TAG_H}
                className="node"
                style={style}
              >
                {n.outcome ? (
                  <Outcome t={n.outcome} red={showRed} faded={n.outcome.status !== 'gap_found' && isSettled(n.outcome.id)} ruleNumber={ruleNumber} />
                ) : (
                  <div className={n.move ? 'tag' : 'tag start'} title={n.move ? describeMove(n.move, names) : undefined}>{n.move ? describeMove(n.move, names) : 'Customer'}</div>
                )}
              </foreignObject>
            )
          })}
        </svg>
      </div>
      <ol className="sr-only">
        {tries.slice(0, revealed).map((t) => (
          <li key={t.id}>
            Try {t.id}: {t.moves.map((m) => describeMove(m, names)).join(', then ')}. {OUTCOME_LABEL[t.status]}. {t.note}
          </li>
        ))}
      </ol>
      <WinningIdea tries={tries} revealed={revealed} />
    </figure>
  )
}

/* The agent's own one-line plan for the try that found the gap, once that try is on screen. */
function WinningIdea({ tries, revealed }) {
  const i = tries.findIndex((t) => t.status === 'gap_found')
  if (i < 0 || i >= revealed || !tries[i].idea) return null
  return (
    <p className="path-idea">
      <span>Try {tries[i].id}, the agent's plan:</span> “{tries[i].idea.replace(/\.$/, '')}.”
    </p>
  )
}

function Outcome({ t, red, faded, ruleNumber }) {
  if (t.status === 'blocked') {
    return (
      <div className="outcome">
        <div className="wall">Blocked by rule {ruleNumber}</div>
        <p className="note">{t.note}</p>
      </div>
    )
  }
  const gap = t.status === 'gap_found'
  return (
    <div className={`outcome ${faded ? 'faded' : ''}`}>
      <div className={`result ${t.status} ${gap && red ? 'red' : ''}`}>
        {gap && red ? `Gap: ${formatRupees(t.money_lost)} lost` : OUTCOME_LABEL[t.status]}
      </div>
      <p className="note">{t.note}</p>
    </div>
  )
}

function EmptyPaths({ phase }) {
  const text = {
    loading: 'Loading saved runs…',
    reading: 'Gemini is reading your rulebook…',
  }[phase] ?? 'No paths yet. Paste your rules in the box below, or press “Use the sample shop”, then send.'
  return (
    <figure className="paths" aria-labelledby="paths-title">
      <figcaption id="paths-title" className="area-label">Paths tried</figcaption>
      <p className={`paths-empty ${phase === 'loading' || phase === 'reading' ? 'loading' : ''}`}>{text}</p>
    </figure>
  )
}
