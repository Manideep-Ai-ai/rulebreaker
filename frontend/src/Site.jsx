// The page around the tool: navbar, the opening section, how it works, and the footer.
// The opening numbers come from the newest saved run, never from fixed text.
import { formatRupees } from './tree.js'
import { HowStepper } from './HowStepper.jsx'
import { GlassCube } from './GlassCube.tsx'

// The hero picture beside the text: the owner's glass cube in the brand's blue-to-green light.
const cube = (
  <div className="hero-visual">
    <GlassCube palette="ocean" wheelZoom={false} aria-label="Decorative glass cube lit in blue and green" />
  </div>
)

const winnerOf = (tries) => tries.find((t) => t.status === 'gap_found')

// One page per nav link, chosen by the address: #/ (finding), #/run, #/test, #/how. No router needed.
export const PAGES = {
  finding: { hash: '#/', title: 'RuleBreaker · Finding' },
  run: { hash: '#/run', title: 'RuleBreaker · The run' },
  test: { hash: '#/test', title: 'RuleBreaker · Test your rules' },
  how: { hash: '#/how', title: 'RuleBreaker · How it works' },
}

/** The page an address asks for, or null for a plain in-page anchor like #run. */
export function pageFromHash(hash) {
  if (hash === '' || hash === '#' || hash === '#/') return 'finding'
  const hit = Object.entries(PAGES).find(([, p]) => p.hash === hash)
  return hit ? hit[0] : hash.startsWith('#/') ? 'finding' : null
}

export function Nav({ page }) {
  const link = (name, long, short) => (
    <a href={PAGES[name].hash} aria-current={page === name ? 'page' : undefined}>
      {short ? <><span className="long">{long}</span><span className="short">{short}</span></> : long}
    </a>
  )
  return (
    <nav className="nav" aria-label="Main">
      <a className="nav-brand" href={PAGES.finding.hash}>RuleBreaker</a>
      <ul className="nav-links">
        <li>{link('finding', 'Finding')}</li>
        <li>{link('run', 'The run', 'Run')}</li>
        <li>{link('test', 'Test your rules', 'Test')}</li>
        <li>{link('how', 'How it works', 'How')}</li>
      </ul>
    </nav>
  )
}

/** "Finding 408ADF · ‘Terms of sale’ · 27 Dec 2026, 11:25" for a saved run. */
export function findingLabel(run) {
  const when = new Date(run.created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  return `Finding ${run.id.slice(0, 6).toUpperCase()} · ‘${run.shop.name || 'Rulebook'}’ · ${when}`
}

/**
 * The opening section is the newest real finding, built from the saved run.
 * With no saved gap it falls back to the one-line pitch.
 * @param {{ run: object|null }} props
 */
export function Hero({ run }) {
  const winner = run && winnerOf(run.tries)
  const pitch = 'RuleBreaker finds the gaps in pricing rules before a customer does.'
  if (!winner) {
    return (
      <header className="hero hero-split">
        <div className="hero-text">
          <h1 className="hero-title">{pitch}</h1>
          <a className="btn primary" href="#/test">Test your rules</a>
        </div>
        {cube}
      </header>
    )
  }
  const found = run.baseline?.found_at
  return (
    <header className="hero hero-split">
      <div className="hero-text">
      <p className="finding-id">{findingLabel(run)}</p>
      <h1 className="hero-title">
        <span className="finding-amount">{formatRupees(winner.money_lost)}</span>
        <span className="finding-line">leaked from a rulebook that broke no rules.</span>
      </h1>
      {run.missing_rule && <p className="finding-missing">Missing rule: {run.missing_rule.replace(/\.$/, '')}.</p>}
      <p className="finding-meta">
        The agent found it at try {winner.id}.{' '}
        {found ? `Random guessing found one at try ${found} of ${run.baseline.tries}.` : `Random guessing found none in ${run.baseline.tries} tries.`}
      </p>
      <div className="hero-foot">
        <a className="btn primary" href="#/run">See the evidence</a>
        <p className="hero-pitch">{pitch}</p>
      </div>
      </div>
      {cube}
    </header>
  )
}

/** @param {{ attacksPerHour: number|undefined }} props */
export function HowItWorks({ attacksPerHour }) {
  return (
    <>
      <HowStepper />
      <section className="how limits-block" aria-labelledby="limits-title">
      <h2 id="limits-title" className="limits-title">What it cannot do yet</h2>
      <ul className="limits">
        <li>It only understands percent discounts, rupee-value extras, minimum orders, the shop's cost and return days. Other rules are listed as “Not tested”.</li>
        <li>With a rulebook this small, random guessing finds a gap almost as often as the AI. The AI's value is the plain explanation and the proven fix.</li>
        <li>Fixes come from a fixed list of two: recalculate benefits after a return, or cap all benefits at the shop's margin.</li>
        <li>New attacks are limited to {attacksPerHour ?? 5} an hour per visitor, and Gemini can be slow when Google is busy.</li>
      </ul>
      </section>
    </>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <p><strong>RuleBreaker</strong> · Gemini reads rules and plans tries. Every rupee is calculated in Python.</p>
      <p>Nothing here touches a real shop. All runs happen in a pretend shop inside this app.</p>
      <p><a href="https://github.com/Manideep-Ai-ai/rulebreaker">Code on GitHub</a></p>
    </footer>
  )
}
