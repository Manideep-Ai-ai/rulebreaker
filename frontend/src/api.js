// Talks to server.py. The page never does the maths itself.

async function errorText(res) {
  try {
    const body = await res.json()
    if (typeof body.detail === 'string') return body.detail
  } catch {
    // not JSON; fall through
  }
  return `The server answered ${res.status}.`
}

async function getJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(await errorText(res))
  return res.json()
}

export const getStatus = () => getJson('/api/status')
export const getRuns = () => getJson('/api/runs')

export async function simulateBill(moves, { fix = null, shop = null } = {}) {
  const res = await fetch('/api/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moves, fix, shop }),
  })
  if (!res.ok) throw new Error(await errorText(res))
  return res.json()
}

export async function approveFix(runId) {
  const res = await fetch('/api/fix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ run_id: runId }),
  })
  if (!res.ok) throw new Error(await errorText(res))
  return res.json()
}

/**
 * Starts an attack and calls onEvent for each line the server streams:
 * {type:'reading'} {type:'rules', shop} {type:'try', try} {type:'done', run} {type:'error', message}
 */
export async function streamAttack({ text, pdfBase64 }, onEvent) {
  const res = await fetch('/api/attack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, pdf_base64: pdfBase64 }),
  })
  if (!res.ok) throw new Error(await errorText(res))
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })
    const lines = buffer.split('\n')
    buffer = lines.pop()
    lines.filter(Boolean).forEach((line) => onEvent(JSON.parse(line)))
    if (done) break
  }
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('The file could not be read.'))
    reader.readAsDataURL(file)
  })
}
