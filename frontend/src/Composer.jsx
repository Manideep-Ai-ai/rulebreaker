// Where a person gives RuleBreaker a rulebook: paste text, or attach a .txt, .md or .pdf.
// Rebuilt from the "AI chat input" (PromptInput) by @jahed on 21st.dev: the pill that opens on click, a model
// picker, an effort switch, + to attach, a file tab that slides up behind the box, and a round send button.
// Changed on purpose: the picker lists only the Gemini models this server runs; effort is the number of
// tries; no microphone; ease-out instead of overshoot, per the motion rules in DESIGN.md.
import { useEffect, useRef, useState } from 'react'

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPT = '.txt,.md,.pdf,text/plain,text/markdown,application/pdf'
const EFFORT_ORDER = ['Low', 'Medium', 'Max']

/** "gemini-3.5-flash-lite" -> "Gemini 3.5 Flash Lite" */
export const modelLabel = (id) => id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

/** Checks the file the person picked. Returns a reason it cannot be used, or null. */
function fileProblem(file) {
  if (!/\.(txt|md|pdf)$/i.test(file.name)) return 'Attach a .txt, .md or .pdf file.'
  if (file.size > MAX_BYTES) return 'That file is over 2 MB. Paste the pricing part as text instead.'
  return null
}

const Icon = {
  gemini: (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 0c.5 4.3 3.7 7.5 8 8-4.3.5-7.5 3.7-8 8-.5-4.3-3.7-7.5-8-8 4.3-.5 7.5-3.7 8-8Z" fill="currentColor" />
    </svg>
  ),
  plus: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 2.5v9M2.5 7h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  arrow: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 12V2m0 0L2.5 6.5M7 2l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  file: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.5 1.5h4.5l3 3v8h-7.5v-11Z M8 1.5v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
}

function Bars({ level }) {
  const on = EFFORT_ORDER.indexOf(level)
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="bars">
      {[[1.5, 8, 4.5], [5.75, 5, 7.5], [10, 2, 10.5]].map(([x, y, h], i) => (
        <rect key={x} x={x} y={y} width="2.5" height={h} rx="1" fill="currentColor" opacity={i <= on ? 1 : 0.3} />
      ))}
    </svg>
  )
}

/** The model picker: a chip that opens a short menu above it. Arrow keys move, Enter picks, Escape closes. */
function ModelMenu({ models, value, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(Math.max(models.indexOf(value), 0))
  const wrap = useRef(null)
  const chip = useRef(null)
  const items = useRef([])

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => !wrap.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [open])

  const show = () => {
    const i = Math.max(models.indexOf(value), 0)
    setHover(i)
    setOpen(true)
    requestAnimationFrame(() => items.current[i]?.focus())
  }
  const close = () => { setOpen(false); chip.current?.focus() }
  const move = (i) => { const n = (i + models.length) % models.length; setHover(n); items.current[n]?.focus() }

  return (
    <div className="model-menu" ref={wrap}>
      <button
        ref={chip} type="button" className={`pill ${open ? 'on' : ''}`} disabled={disabled}
        aria-haspopup="menu" aria-expanded={open} aria-label={`Model: ${modelLabel(value)}. Change model`}
        onClick={() => (open ? setOpen(false) : show())}
      >
        {Icon.gemini}<span key={value} className="pill-text">{modelLabel(value)}</span>
      </button>
      <div
        className={`menu ${open ? 'open' : ''}`} role="menu" aria-label="Gemini model" inert={!open || undefined}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); move(hover + 1) }
          if (e.key === 'ArrowUp') { e.preventDefault(); move(hover - 1) }
          if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close() }
        }}
      >
        <span className="menu-hover" aria-hidden="true" style={{ transform: `translateY(${hover * 36}px)` }} />
        {models.map((m, i) => (
          <button
            key={m} ref={(el) => { items.current[i] = el }} type="button" role="menuitemradio" aria-checked={m === value}
            className="menu-item" tabIndex={i === hover ? 0 : -1}
            onMouseEnter={() => setHover(i)} onClick={() => { onChange(m); close() }}
          >
            {Icon.gemini}<span>{modelLabel(m)}</span>{i === 0 && <span className="menu-note">default</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * @param {{ onSubmit: (input: {text: string, file: File|null, model: string|null, maxTries: number}) => void,
 *           busy: boolean, offReason: string|null, sampleText: string,
 *           models: string[], efforts: Record<string, number> }} props
 */
export default function Composer({ onSubmit, busy, offReason, sampleText, models = [], efforts = {} }) {
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [problem, setProblem] = useState(null)
  const [focused, setFocused] = useState(false)
  const [model, setModel] = useState(null)
  const [effort, setEffort] = useState('Max') // 15 tries, the same budget the saved runs used
  const fileInput = useRef(null)
  const box = useRef(null)
  const area = useRef(null)

  const chosenModel = model ?? models[0] ?? null
  const tries = efforts[effort] ?? 15
  const open = focused || Boolean(text) || Boolean(file)
  const ready = Boolean(text.trim() || file) && !busy && !offReason

  const pick = (e) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    const why = fileProblem(chosen)
    setProblem(why)
    if (!why) setFile(chosen)
  }

  const submit = (e) => {
    e?.preventDefault()
    if (!ready) return
    setProblem(null)
    onSubmit({ text: text.trim(), file, model: chosenModel, maxTries: tries })
  }

  const useSample = () => { setText(sampleText); requestAnimationFrame(() => area.current?.focus()) }

  return (
    <div className="composer-stage">
      <form
        ref={box}
        className={`composer ${open ? 'open' : ''} ${busy ? 'busy' : ''}`}
        onSubmit={submit}
        onFocus={() => setFocused(true)}
        onBlur={(e) => !box.current?.contains(e.relatedTarget) && setFocused(false)}
        aria-label="Your rulebook"
      >
        <div className={`attach-tab ${file ? 'shown' : ''}`} aria-hidden={!file}>
          <div className="attach-tab-inner">
            {file && (
              <span className="attach-file">
                {Icon.file}<span className="attach-name">{file.name}</span>
                <span className="attach-size">{Math.max(1, Math.round(file.size / 1024))} KB</span>
                <button type="button" onClick={() => setFile(null)} aria-label={`Remove ${file.name}`} disabled={busy}>×</button>
              </span>
            )}
          </div>
        </div>

        <div
          className="composer-card"
          onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); area.current?.focus() } }}
        >
          <label htmlFor="rulebook-input" className="sr-only">Your rulebook</label>
          <textarea
            id="rulebook-input" ref={area} className="composer-text" rows={1}
            placeholder={open ? "Paste your shop's pricing rules, or attach a document with +" : 'Paste a pricing rulebook…'}
            value={text} maxLength={20000} disabled={busy}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e)
              if (e.key === 'Escape' && !text && !file) area.current?.blur()
            }}
          />

          <div className="composer-bar" inert={!open || undefined}>
            <div className="composer-bar-inner">
              {chosenModel && <ModelMenu models={models} value={chosenModel} onChange={setModel} disabled={busy} />}
              <button
                type="button" className="pill" disabled={busy}
                onClick={() => setEffort(EFFORT_ORDER[(EFFORT_ORDER.indexOf(effort) + 1) % EFFORT_ORDER.length])}
                aria-label={`Effort: ${effort}, ${tries} tries. Change effort`}
              >
                <Bars level={effort} /><span key={effort} className="pill-text">{effort} · {tries} tries</span>
              </button>

              <input ref={fileInput} type="file" accept={ACCEPT} onChange={pick} hidden />
              <button type="button" className="round ghost" onClick={() => fileInput.current?.click()} disabled={busy} aria-label="Attach a .txt, .md or .pdf file">
                {Icon.plus}
              </button>
            </div>
          </div>

          <button type="submit" className="round send" disabled={!ready} aria-label={busy ? 'Running' : 'Find gaps'}>
            {Icon.arrow}
          </button>
        </div>
      </form>

      <div className="composer-foot">
        {!text && !file
          ? <button type="button" className="link-btn" onClick={useSample} disabled={busy || !sampleText}>Use the sample shop</button>
          : <span>Enter to send · Shift + Enter for a new line</span>}
        {(problem || offReason) && <p className="composer-note" role="alert">{problem || offReason}</p>}
      </div>
    </div>
  )
}
