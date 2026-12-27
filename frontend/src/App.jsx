import { useEffect, useRef, useState } from 'react'
import Rulebook, { ruleLines } from './Rulebook.jsx'
import PathTree from './PathTree.jsx'
import ReceiptPrinter, { movesToDraft } from './ReceiptPrinter.jsx'
import { Nav, Hero, HowItWorks, Footer, findingLabel, PAGES, pageFromHash } from './Site.jsx'
import Composer from './Composer.jsx'
import { fileToBase64, getRuns, getStatus, simulateBill, streamAttack } from './api.js'
import { formatRupees } from './tree.js'

// One step per try: 0.4 s to draw it, then a short hold so each outcome can be read.
const STEP_MS = 700
const REPLAY_MAX_MS = 4000
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const winnerOf = (tries) => tries.find((t) => t.status === 'gap_found')

/** The run's tries on the fixed rulebook, as fixer.py proved them: the winning try now stops at the rule. */
function triesAfterFix(run) {
  const fix = run.after_fix
  return run.tries.map((t) =>
    fix && t.id === fix.replayed_try ? { ...t, status: 'blocked', money_lost: 0, note: 'Same moves, nothing lost' } : t,
  )
}

function baselineLine(run) {
  const b = run?.baseline
  if (!b) return null
  const agentAt = winnerOf(run.tries)?.id
  const random = b.found_at ? `Random guessing found a gap at try ${b.found_at} of ${b.tries}` : `Random guessing found no gap in ${b.tries} tries`
  return agentAt ? `${random}; the agent found one at try ${agentAt}.` : `${random}.`
}

/** Never says the rulebook is safe when random guessing broke it, or when no answer could be read. */
function noGapMessage(tries, run) {
  if (tries.every((t) => t.moves.length === 0)) return "The agent's answers could not be read, so it tested nothing. Try again or pick another model."
  if (run?.baseline?.found_at) return `The agent found no gap in ${tries.length} tries, but random guessing did. This rulebook does have a gap.`
  return `No gap found in ${tries.length} tries. That does not prove there is none.`
}

function messageFor(s, run, hasKey) {
  switch (s.phase) {
    case 'loading':
      return { message: 'Loading…', tone: 'plain' }
    case 'error':
      return { message: s.error, detail: 'Your rulebook is still in the box. Press send to try again.', tone: 'warn' }
    case 'reading':
      return { message: 'Gemini is reading your rulebook…', tone: 'plain' }
    case 'attacking':
      return { message: s.replaying ? 'Replaying every path on the new rulebook…' : `Trying path ${Math.max(s.tries.length, 1)}…`, tone: 'plain' }
    case 'gap':
      return {
        message: 'Gap found. No rule was broken, but the shop lost money.',
        detail: [run?.explanation, run?.suggested_rule
          ? `Suggested rule: ${run.suggested_rule}. Press Approve the fix to add it.`
          : 'Neither of the two fixes this app knows closes this gap without changing honest orders, so a person needs to rewrite the rule.', baselineLine(run)]
          .filter(Boolean)
          .join(' '),
        tone: 'loss',
      }
    case 'fixed':
      return { message: 'New rule added. The same path now stops at a wall.', detail: 'Press Replay with new rule to run every path again on the new rulebook. No AI is used for this.', tone: 'plain' }
    case 'nogap':
      return s.replaying
        ? { message: `${s.tries.length === 1 ? 'The path was' : `All ${s.tries.length} paths were`} replayed on the new rulebook. Nothing lost.`, tone: 'plain' }
        : { message: noGapMessage(s.tries, run), detail: baselineLine(run), tone: 'plain' }
    default:
      return hasKey
        ? { message: 'Paste a rulebook below and press send. Gemini reads it, then tries up to 15 paths.', tone: 'plain' }
        : { message: 'New attacks are off: there is no API key in .env.', detail: 'Saved runs still open from the list at the top.', tone: 'warn' }
  }
}

const EMPTY = { phase: 'loading', tries: [], revealed: 0, ruleAdded: false, replaying: false, error: null, waiting: null, notice: null, done: false }
const NO_DRAFT = { order: '', benefits: [], returned: '' }
const SLOW_NOTE_S = 20
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

export default function App() {
  const [status, setStatus] = useState(null)
  const [runs, setRuns] = useState([])
  const [page, setPage] = useState(() => pageFromHash(window.location.hash) ?? 'finding')
  const content = useRef(null)

  // Nav links change the address; show that page from its top and move focus to it for screen readers.
  useEffect(() => {
    const onHash = () => {
      const next = pageFromHash(window.location.hash)
      if (!next) return // an in-page anchor such as #run
      setPage(next)
      window.scrollTo(0, 0)
      content.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => { document.title = PAGES[page].title }, [page])
  const [run, setRun] = useState(null)
  const [readShop, setReadShop] = useState(null) // rules read mid-attack, before the run is saved
  const [s, setS] = useState(EMPTY)
  const [draft, setDraft] = useState(NO_DRAFT)
  const [printer, setPrinter] = useState({ bill: null, billId: 0, printing: false, error: null })
  const [paperOut, setPaperOut] = useState(false) // the side columns slide down once the bill has fed out
  useEffect(() => { if (page === 'run') setPaperOut(false) }, [page])
  const finishing = useRef(null) // what to do once every streamed try has been drawn

  const shop = readShop ?? run?.shop ?? status?.default_shop
  const fix = s.ruleAdded ? run?.fix : null

  const printBill = async (moves, fixKey = fix, forShop = shop) => {
    setPaperOut(false)
    setPrinter((p) => ({ ...p, printing: true, error: null }))
    try {
      const bill = await simulateBill(moves, { fix: fixKey, shop: forShop })
      setPrinter((p) => ({ bill, billId: p.billId + 1, printing: false, error: null }))
    } catch (err) {
      setPrinter((p) => ({ ...p, printing: false, error: err.message || 'The simulator did not answer.' }))
      setPaperOut(true)
    }
  }
  const printTry = (moves, fixKey, forShop) => {
    setDraft(movesToDraft(moves))
    printBill(moves, fixKey, forShop)
  }

  /** Shows a saved run at its gap moment, even if its fix was approved before: the reviewer presses Fix themselves. */
  const showSaved = (saved, notice = null) => {
    const winner = winnerOf(saved.tries)
    setRun(saved)
    setReadShop(null)
    setS({ ...EMPTY, phase: winner ? 'gap' : 'nogap', tries: saved.tries, revealed: saved.tries.length, notice })
    if (winner) printTry(winner.moves, null, saved.shop)
    else {
      setDraft(NO_DRAFT)
      setPrinter((p) => ({ ...p, bill: null, error: null }))
    }
  }

  // Boot: status first (does the server have a key?), then the saved real runs.
  useEffect(() => {
    getStatus()
      .then((st) => {
        setStatus(st)
        setS((x) => ({ ...x, phase: 'ready' }))
        return getRuns().then((saved) => {
          setRuns(saved)
          if (saved[0]) showSaved(saved[0])
        })
      })
      .catch(() =>
        setS({ ...EMPTY, phase: 'error', error: 'The RuleBreaker server is not answering. Start it with: .venv/bin/uvicorn server:app --port 8000' }),
      )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!s.waiting) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [s.waiting])

  // Re-check the key when the person comes back to the tab, e.g. after editing .env.
  useEffect(() => {
    const recheck = () => getStatus().then(setStatus).catch(() => {})
    window.addEventListener('focus', recheck)
    return () => window.removeEventListener('focus', recheck)
  }, [])

  // Draw streamed tries one at a time; when all are drawn and the run is done, settle.
  useEffect(() => {
    if (s.phase !== 'attacking') return undefined
    if (s.revealed < s.tries.length) {
      // a replay of many tries is capped at about REPLAY_MAX_MS in all, so a reviewer is not kept waiting
      const step = s.replaying ? Math.min(STEP_MS, REPLAY_MAX_MS / s.tries.length) : STEP_MS
      const id = setTimeout(() => setS((x) => ({ ...x, revealed: x.revealed + 1 })), reducedMotion() ? 0 : step)
      return () => clearTimeout(id)
    }
    if (finishing.current) {
      const done = finishing.current
      finishing.current = null
      done()
    }
    return undefined
  }, [s.phase, s.revealed, s.tries.length, s.done])

  const attack = async ({ text, file, model, maxTries }) => {
    finishing.current = null
    const before = run // shown until Gemini has read the new rules, and again if the attack fails
    const started = Date.now()
    // the box is on its own page: go to the run page to watch the run
    window.location.hash = PAGES.run.hash
    setS((x) => ({ ...(before ? x : { ...EMPTY, phase: 'reading' }), waiting: started, notice: null }))
    try {
      const isPdf = file && file.name.toLowerCase().endsWith('.pdf')
      const fileText = file && !isPdf ? await file.text() : ''
      const body = { text: [text, fileText].filter(Boolean).join('\n\n'), pdfBase64: isPdf ? await fileToBase64(file) : null, model, maxTries }
      await streamAttack(body, (event) => {
        if (event.type === 'rules') {
          setRun(null)
          setReadShop(event.shop)
          setDraft(NO_DRAFT) // the last shop's benefits may not exist in this one
          setPrinter((p) => ({ ...p, bill: null }))
          setS({ ...EMPTY, phase: 'attacking', waiting: started })
        } else if (event.type === 'try') {
          setS((x) => ({ ...x, tries: [...x.tries, event.try] }))
        } else if (event.type === 'done') {
          const saved = event.run
          setRuns((list) => [saved, ...list])
          finishing.current = () => {
            setRun(saved)
            setReadShop(null)
            const winner = winnerOf(saved.tries)
            setS((x) => ({ ...x, phase: winner ? 'gap' : 'nogap', waiting: null }))
            if (winner) printTry(winner.moves, null, saved.shop)
          }
          // done: true makes the drawing effect run again, even when every try is already drawn
          setS((x) => ({ ...x, tries: saved.tries, done: true }))
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      })
    } catch (err) {
      finishing.current = null
      const why = err.message || 'The attack stopped before it finished.'
      if (before) showSaved(before, `${why} Showing the last real run instead.`)
      else setS((x) => ({ ...x, phase: 'error', error: why, waiting: null }))
    }
  }

  // Approval lives on this page only: no visitor can change a saved run for anyone else.
  const approve = () => {
    const approved = { ...run, approved: true }
    setRun(approved)
    setS((x) => ({ ...x, phase: 'fixed', tries: triesAfterFix(approved), ruleAdded: true }))
    printTry(winnerOf(approved.tries).moves, approved.fix, approved.shop)
  }

  // Attack again: Python replays every path of this run on the fixed rulebook. No AI involved.
  const replay = async () => {
    try {
      const results = await Promise.all(run.tries.map((t) => (t.moves.length ? simulateBill(t.moves, { fix: run.fix, shop: run.shop }) : null)))
      const tries = run.tries.map((t, i) => {
        const r = results[i]
        if (!r) return t
        const blocked = t.status === 'gap_found' && r.status !== 'gap_found'
        return { ...t, status: blocked ? 'blocked' : r.status, money_lost: r.money_lost, note: blocked ? 'Same moves, nothing lost' : r.reason }
      })
      finishing.current = () => setS((x) => ({ ...x, phase: winnerOf(tries) ? 'gap' : 'nogap' }))
      setS((x) => ({ ...x, phase: 'attacking', replaying: true, tries, revealed: 0 }))
    } catch (err) {
      setS((x) => ({ ...x, phase: 'error', error: err.message }))
    }
  }

  const waited = s.waiting ? Math.max(now - s.waiting, 0) : 0
  const { message, detail, tone } = s.waiting
    ? {
        message: s.phase === 'attacking' ? `Trying path ${Math.max(s.tries.length, 1)}` : 'Gemini is reading your rulebook',
        tone: 'plain',
      }
    : messageFor(s, run, status?.has_key)
  const note = s.notice ?? (waited >= SLOW_NOTE_S * 1000 ? 'Gemini can take up to 2 minutes when Google is busy.' : null)
  const busy = Boolean(s.waiting) || s.phase === 'reading' || s.phase === 'attacking'
  const ruleNumber = shop ? ruleLines(shop).length + 1 : 0
  const names = Object.fromEntries((shop?.benefits ?? []).map((b) => [b.key, b.name]))
  // up while the printer works; down once the paper is out. Never hidden during a live attack, so the paths stay in view.
  const sideOut = String(paperOut || !printer.bill || busy)
  const offReason = status && !status.has_key ? 'Add GOOGLE_API_KEY to the .env file to start new attacks.' : null

  return (
    <div className="site">
      <a className="skip" href="#content">Skip to the content</a>
      <Nav page={page} />
      <main id="content" ref={content} tabIndex={-1}>
      {page === 'finding' && <>
      <Hero run={runs[0] ?? null} />
      </>}

      {page === 'run' && <>
      <section className="board" id="run" aria-labelledby="run-title">
        <h1 id="run-title" className="sr-only">The run</h1>
        <div className="board-bar">
          <p className="audit-line">
            {run ? `${findingLabel(run)} · ${run.model}` : s.waiting ? 'New run in progress' : 'No run yet'}
          </p>
          {runs.length > 1 && (
            <label className="saved-runs">
              <span>Other runs</span>
              <select
                value={run?.id ?? ''}
                disabled={busy}
                onChange={(e) => {
                  const saved = runs.find((r) => r.id === e.target.value)
                  if (saved) showSaved(saved)
                }}
              >
                {!run && <option value="">Choose a run</option>}
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {new Date(r.created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {r.shop.name} ·{' '}
                    {winnerOf(r.tries) ? `${formatRupees(winnerOf(r.tries).money_lost)} gap` : 'no gap'}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="side side-rules" data-out={sideOut}>
        {shop ? (
          <Rulebook shop={shop} torn={s.phase === 'gap' && !s.replaying} patched={s.ruleAdded} missingRule={run?.missing_rule} suggestedRule={run?.suggested_rule} />
        ) : (
          <section className="rulebook" aria-label="The shop's rulebook" />
        )}
        </div>
        <div className="side side-paths" data-out={sideOut}>
          <PathTree tries={s.tries} revealed={s.revealed} phase={s.phase} ruleNumber={ruleNumber} names={names} />
        </div>
        <div className="right">
          <div className={`status ${tone}`} role="status" aria-live="polite">
            {s.notice && <p className="status-note warn">{note}</p>}
            <p className="status-line">
              {message}
              {s.waiting && <span aria-hidden="true"> · {clock(waited)}</span>}
            </p>
            {!s.notice && note && <p className="status-note">{note}</p>}
          </div>
          {shop && (
            <ReceiptPrinter
              shop={shop}
              draft={draft}
              onDraft={setDraft}
              onPrint={(moves) => printBill(moves)}
              onLanded={() => setPaperOut(true)}
              ruleAdded={s.ruleAdded}
              ruleNumber={ruleNumber}
              {...printer}
            >
              <div className="actions">
                <button type="button" className="btn primary" onClick={approve} disabled={busy || s.phase !== 'gap' || !run?.fix || s.replaying}>
                  Approve the fix
                </button>
                <button type="button" className="btn next" onClick={replay} disabled={s.phase !== 'fixed'}>
                  Replay with new rule
                </button>
              </div>
            </ReceiptPrinter>
          )}
          {detail && !s.waiting && <p className="status-detail">{detail}</p>}
        </div>
      </section>
      </>}

      {/* kept mounted while hidden, so a failed run still has the rulebook the visitor typed */}
      <section className="own" aria-labelledby="own-title" hidden={page !== 'test'}>
        <div className="own-inner">
          <h1 id="own-title" className="own-title">Find the gap before a customer does.</h1>
          <p className="own-lede">Paste a pricing rulebook or attach a .txt, .md or .pdf. An AI customer tries to break it; Python checks every rupee.</p>
          <Composer
            onSubmit={attack} busy={busy} offReason={offReason} sampleText={status?.sample_rulebook ?? ''}
            models={status?.models ?? []} efforts={status?.efforts ?? {}}
          />
          <p className="own-shapes">Tests: percent off · rupee value · minimum order · cost share · return days. Anything else is marked “Not tested”.</p>
        </div>
      </section>

      {page === 'how' && <HowItWorks attacksPerHour={status?.attacks_per_hour} />}
      </main>
      <Footer />
    </div>
  )
}
