// The rulebook as a printed page, drawn from the rules the reader agent found (or the pretend shop).
// After a gap it names the missing rule; after Fix the new rule joins the list.
import { formatRupees } from './tree.js'

/** One benefit as a line of plain English, e.g. "8% off orders of ₹5,00,000 or more." */
function benefitText(b) {
  const what = b.percent > 0 ? `${+b.percent.toFixed(2)}% off` : `Worth ${formatRupees(b.flat_value_rupees)}`
  const when = b.minimum_order_rupees > 0 ? ` on orders of ${formatRupees(b.minimum_order_rupees)} or more` : ''
  return `${what}${when}.`
}

/** The rule lines of a shop: every benefit, then returns. */
export function ruleLines(shop) {
  const lines = shop.benefits.map((b) => ({ title: b.name.replace(/\s*\d+(\.\d+)?%$/, ''), text: benefitText(b) }))
  const returns = shop.return_days > 0 ? `Goods may be returned within ${shop.return_days} days.` : 'No returns.'
  return [...lines, { title: 'Returns', text: returns }]
}

/**
 * @param {{ shop: object, torn: boolean, patched: boolean, missingRule: string|null, suggestedRule: string|null }} props
 */
const FINE_PRINT = 'All discounts are a share of the list price and are added together.'
const plain = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export default function Rulebook({ shop, torn, patched, missingRule, suggestedRule }) {
  const rules = ruleLines(shop)
  // ponytail: exact match after normalising; a reworded repeat still shows, add fuzzy matching if that happens often
  const unclear = (shop.unclear ?? []).filter((u) => plain(u) !== plain(FINE_PRINT))
  return (
    <section className={`rulebook ${torn ? 'torn' : ''} ${patched ? 'patched' : ''}`} aria-labelledby="rulebook-title">
      <p className="area-label">The shop's rulebook</p>
      <h2 id="rulebook-title" className="rulebook-title">{shop.name || 'Terms of sale'}</h2>
      <ol className="rules">
        {rules.map((r) => (
          <li key={r.title + r.text}>
            <span className="rule-title">{r.title}.</span> {r.text}
          </li>
        ))}
        {patched && suggestedRule && (
          <li className="new-rule">
            <span className="rule-title">New rule.</span> {suggestedRule}. <span className="badge">Added</span>
          </li>
        )}
      </ol>
      {torn && missingRule && (
        <p className="missing-rule">
          <span className="missing-label">Missing rule</span> The rulebook never says: {missingRule.replace(/\.$/, '').toLowerCase()}.
        </p>
      )}
      <p className="fine-print">
        {FINE_PRINT} Goods cost the shop {+shop.cost_percent.toFixed(2)}% of the list price.
      </p>
      {unclear.length > 0 && (
        <div className="unclear">
          <p className="unclear-title">Not tested: could not be read as a rule</p>
          <ul>
            {unclear.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
