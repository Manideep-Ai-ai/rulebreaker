// The page around the tool: navbar, the opening section, how it works, and the footer.
// The opening numbers come from the newest saved run, never from fixed text.
import { formatRupees } from './tree.js'
import { HowStepper } from './HowStepper.jsx'
import { useEffect, useRef, useState } from 'react'
import { GlassCube } from './GlassCube.tsx'

// How to use it, shown beside the cube. Scrolling lights each step in turn.
const STEPS = [
  ['Paste your rules', 'Paste a pricing rulebook, attach a .txt, .md or .pdf, or use the sample shop.'],
  ['Find gaps', 'An AI customer tries up to 15 legal ways to make you lose money. Python prices every bill.'],
  ['Approve the fix', 'Read the missing rule, approve the new one, and watch the loss fall to ₹0.'],
]

/** Scroll through the stage, 0 to 1: drives the cube's camera and which step is lit. */
function useStageProgress() {
  const stage = useRef(null)
  const progress = useRef(0)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const update = () => {
      const el = stage.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const range = r.height - window.innerHeight
      // tall sticky stage on desktop; on phones the stage simply passes through the screen
      const p = range > 80 ? -r.top / range : (window.innerHeight - r.top) / (window.innerHeight + r.height)
      progress.current = Math.min(1, Math.max(0, p))
      setStep(Math.min(STEPS.length - 1, Math.floor(progress.current * STEPS.length)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return { stage, progress, step }
}

function HowToUse({ step }) {
  return (
    <aside className="stage-steps" aria-labelledby="use-title">
      <h2 id="use-title" className="area-label">How to use it</h2>
      <ol>
        {STEPS.map(([name, line], i) => (
          <li key={name} className={i === step ? 'is-lit' : undefined}>
            <span className="step-num" aria-hidden="true">{i + 1}</span>
            <strong>{name}</strong>
            <p>{line}</p>
          </li>
        ))}
      </ol>
      <a className="stage-link" href="#/test">Test your rules →</a>
    </aside>
  )
}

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
  const { stage, progress, step } = useStageProgress()
  const winner = run && winnerOf(run.tries)
  const pitch = 'RuleBreaker finds the gaps in pricing rules before a customer does.'
  const found = run?.baseline?.found_at
  return (
    <header className="stage" ref={stage}>
      <div className="stage-frame">
        <GlassCube
          className="stage-cube" palette="ocean" wheelZoom={false} interactive={false} progress={progress}
          aria-label="Decorative glass cube lit in blue and green; scrolling turns the camera around it"
        />
        <div className="stage-text">
          {winner ? <>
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
            </div>
            <p className="hero-pitch">{pitch}</p>
          </> : <>
            <h1 className="hero-title">{pitch}</h1>
            <div className="hero-foot"><a className="btn primary" href="#/test">Test your rules</a></div>
          </>}
        </div>
        <HowToUse step={step} />
      </div>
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
