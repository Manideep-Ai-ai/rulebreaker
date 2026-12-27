// The right column: the money lost and the bill that proves it. Python (POST /api/simulate) works out
// every bill. "Try your own bill" lets a person type an order, pick benefits and a return.
// Started from the "Receipt Printer" component by @emiralbayrak038 on 21st.dev; the printer machine was later removed.
import { useEffect, useRef, useState } from 'react'
import { formatRupees } from './tree.js'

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

/**
 * @param {{ draft: {order:string, benefits:string[], returned:string}, onDraft: Function,
 *           onPrint: (moves:string[]) => void, bill: object|null, billId: number,
 *           printing: boolean, error: string|null, ruleAdded: boolean }} props
 */
export default function ReceiptPrinter({ shop, draft, onDraft, onPrint, bill, billId, printing, error, ruleAdded, ruleNumber, children }) {
  const [problem, setProblem] = useState(null)
  const [landed, setLanded] = useState(null) // the bill whose paper has finished feeding out
  useEffect(() => {
    if (bill && reducedMotion()) setLanded(bill)
    if (!bill) setLanded(null)
  }, [bill])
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

  const light = error ? 'Calculator offline' : printing || feeding ? 'Working out the bill…' : bill ? `Bill · rule ${ruleNumber} ${ruleAdded ? 'on' : 'not written yet'}` : ''

  return (
    <section className="bill-panel" aria-labelledby="bill-title">
      <div className="money">
        <p id="bill-title" className="money-label">Money lost</p>
        <p className={`money-amount ${lost > 0 ? 'loss' : ''}`} aria-hidden="true">{formatRupees(lost)}</p>
        <p className="sr-only">{formatRupees(landed?.money_lost ?? 0)} lost on the last bill</p>
        {light && <p className="money-sub">{light}</p>}
      </div>

      {children /* the actions sit between the money and the bill that proves it */}

      <div className="bill-wrap">
        {bill && <Receipt key={billId} bill={bill} onLanded={() => setLanded(bill)} />}
      </div>

      <details className="own-bill">
        <summary>Try your own bill</summary>
        <form className="bill-form" onSubmit={submit} noValidate>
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
          <button type="submit" className="btn" disabled={printing}>
            {printing ? 'Working…' : 'Work out the bill'}
          </button>
        </form>
      </details>
    </section>
  )
}

function Receipt({ bill, onLanded }) {
  const money = (n) => (n < 0 ? `−${formatRupees(-n)}` : formatRupees(n))
  const unearned = bill.lines.some((l) => l.unearned)
  return (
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
  )
}
