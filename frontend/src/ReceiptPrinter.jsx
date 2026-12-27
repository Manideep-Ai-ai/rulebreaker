// The right column: the money lost and the bill that proves it. Python (POST /api/simulate) works out
// every bill. "Try your own bill" lets a person type an order, pick benefits and a return.
// Ported from the "Receipt Printer" component by @emiralbayrak038 on 21st.dev to plain JSX + CSS (no framer-motion):
// the machine, its display, the stepped paper feed and the pull-to-tear. The tip buttons became the bill's own choices.
import { useEffect, useRef, useState } from 'react'
import { formatRupees } from './tree.js'
import { fall, snapBack, stretch, unstretch, velocityOf, willTear } from './tear.js'

const COUNT_MS = 600

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts from the last shown amount to the new one, once. Jumps there with reduced motion. */
function useCountTo(target) {
  const [shown, setShown] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = from.current
    if (start === target || reducedMotion()) {
      from.current = target
      setShown(target)
      return undefined
    }
    let frame
    const t0 = performance.now()
    const tick = (now) => {
      const p = Math.min((now - t0) / COUNT_MS, 1)
      setShown(Math.round(start + (target - start) * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      from.current = target
    }
  }, [target])
  return shown
}

/** Moves for the simulator, in the same words the agent uses. */
export function draftToMoves({ order, benefits, returned }) {
  const moves = [`place_order ${order}`, ...benefits.map((b) => `claim_benefit ${b}`)]
  return Number(returned) > 0 ? [...moves, `return_items ${returned}`] : moves
}

export function movesToDraft(moves) {
  return moves.reduce(
    (d, move) => {
      const [action, arg] = move.split(' ')
      if (action === 'place_order') return { ...d, order: arg }
      if (action === 'claim_benefit') return { ...d, benefits: [...d.benefits, arg] }
      if (action === 'return_items') return { ...d, returned: arg }
      return d
    },
    { order: '', benefits: [], returned: '' },
  )
}

function validate({ order, returned }) {
  const o = Number(order)
  const r = Number(returned || 0)
  if (!Number.isInteger(o) || o <= 0) return 'Enter an order amount in whole rupees.'
  if (o > 1e9) return 'Keep the order under ₹100 crore.'
  if (!Number.isInteger(r) || r < 0) return 'Enter the return in whole rupees, or leave it empty.'
  if (r > o) return 'You cannot return more than you ordered.'
  return null
}

const DRAG_START_PX = 10 // a finger must move this far, mostly down, before it counts as a pull

/**
 * @param {{ draft: {order:string, benefits:string[], returned:string}, onDraft: Function,
 *           onPrint: (moves:string[]) => void, onLanded?: () => void, bill: object|null, billId: number,
 *           printing: boolean, error: string|null, ruleAdded: boolean }} props
 */
export default function ReceiptPrinter({ shop, draft, onDraft, onPrint, onLanded, bill, billId, printing, error, ruleAdded, ruleNumber, children }) {
  const [problem, setProblem] = useState(null)
  const [landed, setLanded] = useState(null) // the bill whose paper has finished feeding out
  const [torn, setTorn] = useState(false)
  const printBtn = useRef(null)
  const land = (b) => {
    setLanded(b)
    onLanded?.()
  }
  useEffect(() => {
    setTorn(false)
    if (bill && reducedMotion()) land(bill)
    if (!bill) setLanded(null)
  }, [bill]) // eslint-disable-line react-hooks/exhaustive-deps
  const lost = useCountTo(landed?.money_lost ?? 0)
  const feeding = bill && landed !== bill

  const submit = (e) => {
    e.preventDefault()
    const why = validate(draft)
    setProblem(why)
    if (!why) onPrint(draftToMoves(draft))
  }
  const toggle = (key) =>
    onDraft({
      ...draft,
      benefits: draft.benefits.includes(key) ? draft.benefits.filter((b) => b !== key) : [...draft.benefits, key],
    })

  const lamp = error ? 'off' : printing || feeding ? 'busy' : 'ready'
  const light = error ? 'Calculator offline' : printing || feeding ? 'Printing…' : bill ? `Rule ${ruleNumber} ${ruleAdded ? 'on' : 'not written yet'}` : 'Ready'

  return (
    <section className="printer-col" aria-labelledby="bill-title">
      <div className="printer">
        <div className="display">
          <p className="display-top">
            <span id="bill-title">Money lost</span>
            <span className={`lamp ${lamp}`} aria-hidden="true" />
          </p>
          <p className={`display-amount ${lost > 0 ? 'loss' : ''}`} aria-hidden="true">{formatRupees(lost)}</p>
          <p className="sr-only">{formatRupees(landed?.money_lost ?? 0)} lost on the last bill</p>
          <p className="display-sub">{light}</p>
        </div>

        <form className="printer-controls" onSubmit={submit} noValidate>
          <div className="field-row">
            <label className="field">
              <span>Order ₹</span>
              <input inputMode="numeric" type="number" min="1" step="1" placeholder="1000000" value={draft.order}
                onChange={(e) => onDraft({ ...draft, order: e.target.value })} />
            </label>
            <label className="field">
              <span>Return ₹</span>
              <input inputMode="numeric" type="number" min="0" step="1" placeholder="0" value={draft.returned}
                onChange={(e) => onDraft({ ...draft, returned: e.target.value })} />
            </label>
          </div>
          <fieldset className="chips">
            <legend>Benefits claimed</legend>
            {shop.benefits.map(({ key, name: label }) => (
              <label key={key} className="chip">
                <input type="checkbox" checked={draft.benefits.includes(key)} onChange={() => toggle(key)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          {(problem || error) && <p className="form-problem" role="alert">{problem || error}</p>}
          <button ref={printBtn} type="submit" className="print-btn" disabled={printing}>
            {printing ? 'Printing…' : bill && !torn ? 'Print again' : 'Print bill'}
          </button>
        </form>
        <div className="slot" aria-hidden="true" />
      </div>

      <div className="paper-well">
        {bill && !torn && (
          <Receipt key={billId} bill={bill} ready={!feeding} onLanded={() => land(bill)} onTear={() => setTorn(true)}
            onTearButton={() => printBtn.current?.focus({ preventScroll: true })} />
        )}
        {torn && <p className="torn-note">Bill torn off.</p>}
      </div>

      {children /* Approve and Replay sit under the printer */}
    </section>
  )
}

/**
 * Pull-to-tear for the paper. It moves the element directly, so a pull never waits for a React render,
 * and a paper on its way back can be grabbed again from wherever it is.
 */
function useTear(ready, onTear) {
  const paper = useRef(null)
  const y = useRef(0) // where the paper is now
  const frame = useRef(0)
  const drag = useRef(null) // { id, from, points, active, x0, y0 }
  const [held, setHeld] = useState(false)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const show = (next, opacity = 1) => {
    y.current = next
    if (!paper.current) return
    paper.current.style.transform = next ? `translateY(${next}px)${reducedMotion() ? '' : ` rotate(${next / 60}deg)`}` : ''
    paper.current.style.opacity = opacity
  }
  const play = (motion, velocity, then) => {
    const from = y.current
    const t0 = performance.now()
    const tick = (now) => {
      const next = motion(from, velocity, Math.max(0, now - t0) / 1000)
      show(next.y, next.opacity)
      if (next.done) then?.()
      else frame.current = requestAnimationFrame(tick)
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(tick)
  }
  const tear = (velocity = 0) => {
    if (leaving || !ready) return
    if (reducedMotion()) return onTear()
    setLeaving(true)
    play(fall, velocity, onTear)
  }
  const settle = (velocity) => (reducedMotion() ? show(0) : play(snapBack, velocity))

  const onPointerDown = (e) => {
    if (!ready || leaving || drag.current || e.button !== 0) return
    const mouse = e.pointerType === 'mouse'
    if (!mouse && !e.target.closest('.paper-grip')) return // a finger on the rest of the paper scrolls the page
    cancelAnimationFrame(frame.current)
    drag.current = { id: e.pointerId, from: e.clientY - unstretch(y.current), points: [{ y: e.clientY, t: e.timeStamp }], active: mouse, x0: e.clientX, y0: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    setHeld(true)
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const points = [...d.points.slice(-9), { y: e.clientY, t: e.timeStamp }]
    const dy = e.clientY - d.y0
    const starts = !d.active && dy > DRAG_START_PX && dy > Math.abs(e.clientX - d.x0)
    // start from here, so the paper does not jump by the distance spent deciding
    drag.current = { ...d, points, active: d.active || starts, from: starts ? d.from + dy : d.from }
    if (drag.current.active) show(stretch(e.clientY - drag.current.from))
  }
  const release = (e, cancelled) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    setHeld(false)
    const velocity = d.active && !cancelled ? velocityOf(d.points, e.timeStamp) : 0
    if (d.active && !cancelled && willTear(y.current, velocity)) tear(velocity)
    else if (y.current) settle(velocity)
  }
  return {
    paper, held, leaving, tear,
    handlers: { onPointerDown, onPointerMove, onPointerUp: (e) => release(e, false), onPointerCancel: (e) => release(e, true) },
  }
}

/** The paper. Pull or flick it down (or press "Tear off") to tear it from the machine. */
function Receipt({ bill, ready, onLanded, onTear, onTearButton }) {
  const money = (n) => (n < 0 ? `−${formatRupees(-n)}` : formatRupees(n))
  const unearned = bill.lines.some((l) => l.unearned)
  const { paper, held, leaving, tear, handlers } = useTear(ready, onTear)

  return (
    <>
      <div ref={paper} className={`paper ${ready ? 'ready' : ''} ${held ? 'held' : ''} ${leaving ? 'leaving' : ''}`} {...handlers}>
      <article
        className="receipt"
        onAnimationEnd={(e) => e.target === e.currentTarget && onLanded()}
        aria-label="Bill"
      >
        {bill.status === 'rejected' ? (
          <>
            <p className="receipt-big">Rejected</p>
            <p className="receipt-note">{bill.reason}</p>
          </>
        ) : (
          <>
            {bill.lines.map((l) => (
              <p key={l.label} className="receipt-line">
                <span>{l.label}{l.unearned ? ' *' : ''}</span>
                <span>{money(l.amount)}</span>
              </p>
            ))}
            <hr />
            <p className="receipt-line"><span>Customer paid</span><span>{money(bill.customer_paid)}</span></p>
            <p className="receipt-line"><span>Shop's cost</span><span>{money(bill.shop_cost)}</span></p>
            <p className="receipt-line strong"><span>Profit</span><span>{money(bill.profit)}</span></p>
            {bill.fair_profit !== bill.profit && (
              <p className="receipt-line"><span>Fair profit</span><span>{money(bill.fair_profit)}</span></p>
            )}
            <p className="receipt-note">{bill.reason}</p>
            {unearned && <p className="receipt-foot">* Not earned by the goods kept</p>}
          </>
        )}
      </article>
      <span className="paper-grip" aria-hidden="true" />
      </div>
      <button type="button" className="tear-btn" disabled={!ready || leaving} onClick={() => { onTearButton(); tear() }}>Tear off</button>
    </>
  )
}
