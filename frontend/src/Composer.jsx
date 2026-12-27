// Where a person gives RuleBreaker a rulebook: paste text, or attach a .txt, .md or .pdf.
// Started from the "AI chat input" component by @jahed on 21st.dev; now a plain form, because sending a
// rulebook is one action, not a conversation. Enter adds a line; Ctrl/Cmd + Enter sends.
import { useRef, useState } from 'react'

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPT = '.txt,.md,.pdf,text/plain,text/markdown,application/pdf'

function Paperclip() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10.5 4.5 5.4 9.6a1.6 1.6 0 0 0 2.3 2.3l5.3-5.3a3 3 0 0 0-4.3-4.3L3.4 7.6a4.4 4.4 0 0 0 6.2 6.2l4.1-4.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** Checks the file the person picked. Returns a reason it cannot be used, or null. */
function fileProblem(file) {
  const name = file.name.toLowerCase()
  if (!/\.(txt|md|pdf)$/.test(name)) return 'Attach a .txt, .md or .pdf file.'
  if (file.size > MAX_BYTES) return 'That file is over 2 MB. Paste the pricing part as text instead.'
  return null
}

/**
 * @param {{ onSubmit: (input: {text: string, file: File|null}) => void, busy: boolean,
 *           offReason: string|null, sampleText: string }} props
 */
export default function Composer({ onSubmit, busy, offReason, sampleText }) {
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [problem, setProblem] = useState(null)
  const fileInput = useRef(null)
  const ready = (text.trim() || file) && !busy && !offReason

  const pick = (e) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    const why = fileProblem(chosen)
    setProblem(why)
    if (!why) setFile(chosen)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!ready) return
    setProblem(null)
    onSubmit({ text: text.trim(), file })
  }

  return (
    <form className={`composer ${busy ? 'busy' : ''}`} onSubmit={submit} aria-labelledby="composer-label">
      <label id="composer-label" htmlFor="rulebook-input" className="composer-label">
        Your rulebook
      </label>
      <textarea
        id="rulebook-input"
        className="composer-text"
        placeholder="Paste your shop's pricing rules here, or attach a document."
        value={text}
        maxLength={20000}
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
        }}
      />

      <div className="composer-bar">
        <input ref={fileInput} type="file" accept={ACCEPT} onChange={pick} hidden />
        <button type="button" className="composer-tool" onClick={() => fileInput.current?.click()} disabled={busy}>
          <Paperclip /> Attach a file
        </button>
        {file && (
          <span className="file-chip">
            {file.name}
            <button type="button" onClick={() => setFile(null)} aria-label={`Remove ${file.name}`} disabled={busy}>
              ×
            </button>
          </span>
        )}
        {!text && !file && (
          <button type="button" className="composer-tool plain" onClick={() => setText(sampleText)} disabled={busy || !sampleText}>
            Use the sample shop
          </button>
        )}
        <button type="submit" className="btn primary send" disabled={!ready}>
          {busy ? 'Running…' : 'Find gaps'}
        </button>
      </div>

      {(problem || offReason) && (
        <p className="composer-note" role="alert">{problem || offReason}</p>
      )}
    </form>
  )
}
