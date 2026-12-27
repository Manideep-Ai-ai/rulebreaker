/*
 * Scroll-driven process stepper, ported from floo.design (the "5 steps from the first call to launch" section).
 * Based on the Marquee portfolio by Andrii Boichuk.
 * © 2026 Andrii Boichuk · https://aboichuk.com · Code: MIT License, keep this notice
 * (https://aboichuk.com/privacy/#license) · ref ab-fbf82ebd
 *
 * Changes for RuleBreaker: plain JSX + CSS (no Tailwind/TypeScript), the page's own fonts,
 * a sticky area that sits below the navbar, and new line drawings for RuleBreaker's own steps.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

export const STEPS = [
  { title: 'Read the rulebook', description: 'Gemini reads the pasted rules and turns each discount, free extra and return rule into numbers a calculator can use.' },
  { title: 'Attack it', description: 'Gemini plays a customer who never breaks a rule. Each try is a short plan: order, claim, return. It gets 5, 10 or 15 tries.' },
  { title: 'Check every rupee', description: 'Python, not the AI, works out the real bill. A try counts as a gap only if the shop really lost money.' },
  { title: 'Name the missing rule', description: 'Gemini explains the gap in plain words and says which rule the shop forgot to write down.' },
  { title: 'Prove the fix', description: 'Python replays the attack and normal orders with the new rule. It is accepted only if the gap closes and honest customers pay the same.' },
]

// Line drawings on a 616 × 486 canvas. Kinds: l = drawn line, w = white backing, h = dotted fill,
// d = dotted guide. The number is the draw order. t = labels [text, x, y, anchor].
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const chip = (y) => `M440 ${y}h120v44h-120z`
const teeth = Array.from({ length: 6 }, () => 'l-15 12l-15 -12').join('')
const bricks = [146, 172, 198, 224, 250, 276, 302, 328].map((y, i) => `M360 ${y}h50M${i % 2 ? 372 : 385} ${y}v26`).join('')
const ART = [
  {
    p: [
      ['w', 0, 'M120 110h170l40 40v230h-210z'], ['l', 0, 'M120 110h170l40 40v230h-210zM290 110v40h40'],
      ['l', 1, 'M150 175h120M150 200h150M150 225h95M150 265h140M150 290h115M150 330h150'],
      ['d', 2, 'M350 247h66'], ['l', 2, 'M408 237l12 10l-12 10'],
      ['w', 3, chip(160) + chip(225) + chip(290)], ['l', 3, chip(160) + chip(225) + chip(290)],
      ['h', 4, chip(160)],
    ],
    t: [['Rulebook', 225, 92, 'middle'], ['Rules as numbers', 500, 142, 'middle'], ['10% off', 500, 186, 'middle'], ['₹ value', 500, 251, 'middle'], ['min. order', 500, 316, 'middle']],
  },
  {
    p: [
      ['l', 0, 'M124 243C190 243 190 130 246 130M124 243H246M124 243C190 243 190 356 246 356'],
      ['w', 1, circle(110, 243, 14) + circle(260, 130, 14) + circle(260, 243, 14) + circle(260, 356, 14)],
      ['l', 1, circle(110, 243, 14) + circle(260, 130, 14) + circle(260, 243, 14) + circle(260, 356, 14)],
      ['l', 2, 'M274 243C340 243 340 190 396 190M274 243C340 243 340 300 396 300M252 122l16 16M268 122l-16 16M252 348l16 16M268 348l-16 16'],
      ['w', 3, circle(410, 190, 14) + circle(410, 300, 14)], ['l', 3, circle(410, 190, 14) + circle(410, 300, 14) + 'M402 182l16 16M418 182l-16 16'],
      ['l', 4, 'M424 300H522'], ['w', 5, circle(540, 300, 18)], ['l', 5, circle(540, 300, 18)], ['h', 6, circle(540, 300, 18)],
    ],
    t: [['Start', 110, 212, 'middle'], ['Try 1', 260, 100, 'middle'], ['Try 2', 260, 213, 'middle'], ['Try 3', 260, 392, 'middle'], ['Gap found', 540, 262, 'middle']],
  },
  {
    p: [
      ['w', 0, `M220 96h180v290${teeth}z`], ['l', 0, `M220 96h180v290${teeth}z`],
      ['l', 1, 'M245 140h85M355 140h20M245 172h100M355 172h20M245 204h70M355 204h20M245 236h90M355 236h20M245 268h60M355 268h20'],
      ['l', 2, 'M240 300h140'], ['w', 3, 'M240 318h140v34h-140z'], ['l', 3, 'M240 318h140v34h-140z'], ['h', 4, 'M240 318h140v34h-140z'],
      ['d', 5, 'M392 335h40'],
    ],
    t: [['The real bill', 310, 70, 'middle'], ['Money the shop lost', 442, 339, 'start']],
  },
  {
    p: [
      ['w', 0, 'M110 110h300v40h-300zM110 170h300v40h-300zM110 290h300v40h-300z'],
      ['l', 0, 'M110 110h300v40h-300zM110 170h300v40h-300zM110 290h300v40h-300z'],
      ['l', 1, 'M130 130h150M130 190h190M130 310h120'], ['d', 2, 'M110 230h300v40h-300z'],
      ['l', 3, circle(400, 250, 64) + 'M446 296l62 62'], ['h', 4, 'M110 230h300v40h-300z'],
    ],
    t: [['The rules as written', 260, 92, 'middle'], ['Missing rule', 480, 190, 'start']],
  },
  {
    p: [
      ['w', 0, 'M360 120h50v234h-50z'], ['l', 0, 'M360 120h50v234h-50z'], ['h', 1, 'M360 120h50v234h-50z'], ['l', 1, bricks],
      ['l', 2, 'M90 300C200 300 250 230 344 230'], ['l', 2, 'M332 218l14 12l-14 12'],
      ['d', 3, 'M90 400H500'], ['l', 4, 'M512 398l10 10l22 -24'],
    ],
    t: [['Gap blocked', 385, 100, 'middle'], ['Honest orders pay the same', 300, 432, 'middle']],
  },
]

const MOTION = { lag: 0.82, smooth: 90, neck: 120 }
const TICK = { rest: 14, peak: 34, reach: 90, w: 1 }
const PAD = 8 // pill inset from the track ends
const Y = 26 // track centre line
const FLIP_MS = 760
const SVGNS = 'http://www.w3.org/2000/svg'
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t))
const ease3 = (t) => t * t * (3 - 2 * t)
const CLS = { l: 'ps-l', d: 'ps-d', w: 'ps-w', h: 'ps-h' }

function Words({ text }) {
  return text.split(' ').map((w, i) => (
    <span key={i} className="ps-w8" style={{ '--w': i }}>{w} </span>
  ))
}

function StepArt({ art, state, uid }) {
  const ht = `${uid}-ht`
  return (
    <svg className="ps-art" data-s={state} viewBox="0 0 616 486" aria-hidden="true" style={{ '--n': 7 }}>
      <defs>
        <pattern id={ht} width="3.4" height="3.4" patternUnits="userSpaceOnUse">
          <circle cx="1.7" cy="1.7" r="0.62" fill="currentColor" stroke="none" />
        </pattern>
      </defs>
      {state !== 'off' && art.p.map(([k, g, d], i) => (
        <path key={i} d={d} className={CLS[k]} style={{ '--g': g }} pathLength={k === 'l' ? 1 : undefined} fill={k === 'h' ? `url(#${ht})` : undefined} />
      ))}
      {state !== 'off' && art.t.map(([t, x, y, a], i) => (
        <text key={t} className="ps-t" x={x} y={y} textAnchor={a} style={{ '--i': i }}>{t}</text>
      ))}
    </svg>
  )
}

/**
 * @param {{ heading?: string, headingMuted?: string, steps?: {title: string, description: string}[], stepLength?: number, drawSpeed?: number }} props
 */
export function HowStepper({ heading = 'How it works', headingMuted = 'from your rulebook to a proven fix', steps = STEPS, stepLength = 60, drawSpeed = 1 }) {
  const list = steps.slice(0, ART.length)
  const n = list.length
  const titles = list.map((s) => s.title).join('\n')
  const uid = useId().replace(/:/g, '')
  const [active, setActive] = useState(0)
  const [leaving, setLeaving] = useState(null)
  const rootRef = useRef(null), stickyRef = useRef(null), trackRef = useRef(null), ticksRef = useRef(null)
  const pillRef = useRef(null), numRef = useRef(null), nameRef = useRef(null), oldRef = useRef(null), tipRef = useRef(null)
  const blobRef = useRef(null), neckRef = useRef(null), measureRef = useRef(null)
  const dotsRef = useRef([]), bdotsRef = useRef([])

  useEffect(() => {
    if (leaving === null) return
    const t = setTimeout(() => setLeaving(null), 320)
    return () => clearTimeout(t)
  }, [leaving, active])

  // Scroll progress picks the step; the pill stretches between a smoothed and a lagged position
  // and flows out of the past dots through a goo filter, while ticks swell near it.
  useLayoutEffect(() => {
    const R = rootRef.current, St = stickyRef.current, T = trackRef.current, S = ticksRef.current, pill = pillRef.current
    const num = numRef.current, name = nameRef.current, old = oldRef.current, tip = tipRef.current
    const blob = blobRef.current, neck = neckRef.current, M = measureRef.current
    if (!R || !St || !T || !S || !pill || !num || !name || !old || !tip || !blob || !neck || !M || n < 2) return
    const names = titles.split('\n')
    const dots = dotsRef.current, bdots = bdotsRef.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const k = { W: 0, pillH: 36, dot: 24, neck: 0, flipGap: Infinity }
    let tt = [], w = [], nw = [], ticks = []
    let smooth = -1, lag = 0, vt = 0, cur = -1, last = 0
    let flip = 0, ot = 0, fromOt = 0, flipAt = 0, oldFlip = 0, oldW = 0, oldUntil = 0

    // The sticky area starts below the navbar, so progress runs over the scroll it actually has.
    const progress = () => {
      const r = R.getBoundingClientRect()
      const top = parseFloat(getComputedStyle(St).top) || 0
      return clamp((top - r.top) / Math.max(1, r.height - St.offsetHeight))
    }
    const xAt = (s) => {
      const i = Math.min(n - 2, Math.max(0, Math.floor(s)))
      return tt[i] + (tt[i + 1] - tt[i]) * (s - i) + 0.5
    }
    const restart = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c) }

    const frame = (now, force = false) => {
      if (!tt.length) return
      const dt = last && !force ? Math.min(64, now - last) : 16.7
      last = now
      const raw = clamp(progress() * n - 0.5, 0, n - 1)
      smooth = force || reduce || smooth < 0 ? raw : smooth + (raw - smooth) * (1 - Math.exp(-dt / MOTION.smooth))
      const lagT = -16.7 / Math.log(MOTION.lag)
      lag = force || reduce ? smooth : lag + (raw - lag) * (1 - Math.exp(-dt / (MOTION.smooth + 2 * lagT)))
      const Nt = xAt(smooth), Vt = xAt(lag), half = k.pillH / 2
      const fits = (i) => Nt - half + w[i] <= k.W - PAD
      let at = Math.round(smooth)
      if (at > 0 && !fits(at) && fits(at - 1)) at -= 1
      if (at !== cur) {
        const first = cur < 0
        if (!first && !reduce) {
          old.textContent = name.textContent
          oldFlip = flip; oldW = nw[cur]; oldUntil = now + 260
          restart(old, 'is-out')
        }
        const prev = cur
        cur = at
        num.textContent = String(cur + 1)
        name.textContent = names[cur]
        tip.textContent = names[cur]
        if (!first && !reduce) { restart(pill, 'is-swap'); restart(tip, 'is-swap') }
        dots.forEach((d, i) => (i === cur ? d?.setAttribute('aria-current', 'step') : d?.removeAttribute('aria-current')))
        setActive(cur)
        if (!first) setLeaving(prev)
      }
      // Near the end the pill flips to grow leftwards from its dot.
      const want = fits(cur) ? 0 : 1
      if (want !== flip) { flip = want; fromOt = ot; flipAt = now }
      ot = force || reduce ? want : fromOt + (want - fromOt) * ease3(clamp((now - flipAt) / FLIP_MS))
      const step = (w[cur] - vt) * (1 - 0.72 ** (dt / 16.7))
      vt = force || reduce || !vt ? w[cur] : vt + clamp(step, -3.5, 3.5)
      const over = Math.max(ot, clamp((Nt - half + vt - (k.W - PAD)) / Math.max(1, vt - k.pillH)))
      const fit = (x) => clamp(x, PAD + vt / 2, k.W - PAD - vt / 2)
      const shift = ((1 - 2 * over) * (vt - k.pillH)) / 2
      const a = fit(Nt + shift), b = fit(Vt + shift), left = a - vt / 2
      pill.style.width = `${vt.toFixed(2)}px`
      pill.style.transform = `translate3d(${left.toFixed(2)}px,0,0)`
      num.style.transform = `translate3d(${(Nt - k.dot / 2 - left).toFixed(2)}px,0,0)`
      name.style.transform = `translate3d(${((flip ? Nt - half - nw[cur] : Nt + half) - left).toFixed(2)}px,-50%,0)`
      if (now < oldUntil) old.style.transform = `translate3d(${((oldFlip ? Nt - half - oldW : Nt + half) - left).toFixed(2)}px,-50%,0)`
      else old.classList.remove('is-out')
      const bx = Math.min(a, b) - vt / 2, bw = Math.abs(a - b) + vt
      blob.style.width = `${bw.toFixed(2)}px`
      blob.style.transform = `translate3d(${bx.toFixed(2)}px,0,0)`
      // Goo neck from the last dot behind the pill; it thins as the pill pulls away.
      let nx = 0, nf = 0, gap = Infinity
      for (let i = n - 1; i >= 0; i--) {
        if (tt[i] + 0.5 + k.dot / 2 <= bx) { nx = tt[i] + 0.5; nf = bx + vt / 2; gap = bx - (nx + k.dot / 2); break }
      }
      const G = k.neck + (Math.min(k.neck, k.flipGap) - k.neck) * over
      const nh = gap <= 0 || reduce ? 0 : k.dot * 0.62 * Math.max(0, 1 - gap / G)
      neck.style.setProperty('--nh', `${nh < 3 ? 0 : nh.toFixed(2)}px`)
      neck.style.width = `${Math.max(0, nf - nx).toFixed(2)}px`
      neck.style.transform = `translate3d(${nx.toFixed(2)}px,0,0)`
      const reach = Math.max(Nt, Vt), r = k.dot / 2 - 2
      dots.forEach((d, i) => {
        if (!d) return
        const x = tt[i] + 0.5
        d.classList.toggle('is-past', x <= reach + 0.5)
        d.classList.toggle('is-covered', x + r > bx && x - r < bx + bw)
        d.classList.toggle('is-here', i === cur && x <= Nt + 0.5)
        d.classList.toggle('is-ahead', i === cur && x > Nt + 0.5)
      })
      bdots.forEach((d, i) => d?.classList.toggle('is-past', tt[i] + 0.5 <= reach + 0.5))
      for (const t of ticks) {
        const past = t.x + 0.5 <= reach + 0.5
        if (past !== t.past) { t.past = past; t.el.classList.toggle('is-past', past) }
        const e = Math.max(0, bx - t.x, t.x - (bx + bw))
        const h = Math.round((TICK.rest + (TICK.peak - TICK.rest) * ease3(clamp(1 - e / TICK.reach))) * 2) / 2
        if (h !== t.h) {
          t.h = h
          t.el.setAttribute('y1', String(Y + (h - TICK.w) / 2))
          t.el.setAttribute('y2', String(Y - (h - TICK.w) / 2))
        }
      }
    }

    const measure = () => {
      const W = T.clientWidth
      if (!W) return
      R.classList.remove('is-compact')
      Object.assign(k, { W, pillH: pill.offsetHeight, dot: dots[0]?.offsetWidth ?? 24 })
      const half = k.pillH / 2
      const pills = [...M.children]
      const place = () => Array.from({ length: n }, (_, i) => Math.round(PAD + half + ((W - 2 * PAD - k.pillH - 1) * i) / (n - 1)))
      const widths = () => pills.map((p) => Math.ceil(p.getBoundingClientRect().width))
      tt = place()
      w = widths()
      nw = pills.map((p) => p.lastElementChild.getBoundingClientRect().width)
      if (tt[n - 1] + half - w[n - 1] - 6 < tt[n - 2] + k.dot / 2 || w.some((x, i) => i < n - 1 && tt[i] - half + x + 6 > tt[i + 1] - k.dot / 2)) {
        R.classList.add('is-compact')
        tt = place()
        w = widths()
      }
      const span = tt[1] - tt[0]
      k.neck = Math.min((MOTION.neck * span) / (1200 / n), span - (k.pillH + k.dot) / 2)
      k.flipGap = tt[n - 1] + half - w[n - 1] - (tt[n - 2] + k.dot / 2)
      dots.forEach((d, i) => d && (d.style.left = `${tt[i] + 0.5}px`))
      bdots.forEach((d, i) => d && (d.style.left = `${tt[i] + 0.5}px`))
      const xs = []
      for (let g = 0; g < n - 1; g++) {
        const gw = tt[g + 1] - tt[g], c = Math.max(4, Math.round(gw / 12))
        for (let j = 0; j < c; j++) xs.push(tt[g] + Math.round((j * gw) / c))
      }
      xs.push(tt[n - 1])
      S.setAttribute('viewBox', `0 0 ${W} ${Y}`)
      S.replaceChildren()
      ticks = xs
        .filter((x) => tt.every((t) => Math.abs(x - t) >= k.dot / 2 + 4))
        .map((x) => {
          const el = document.createElementNS(SVGNS, 'line')
          el.setAttribute('class', 'ps-tick')
          for (const [a, v] of [['x1', x + 0.5], ['x2', x + 0.5], ['y1', Y + (TICK.rest - TICK.w) / 2], ['y2', Y - (TICK.rest - TICK.w) / 2]]) el.setAttribute(a, String(v))
          S.append(el)
          return { x, el, past: false, h: TICK.rest }
        })
      frame(performance.now(), true)
    }

    let raf = 0, live = false
    const loop = (t) => { frame(t); raf = live ? requestAnimationFrame(loop) : 0 }
    const io = new IntersectionObserver(([e]) => {
      live = e.isIntersecting
      if (live && !raf) { last = 0; raf = requestAnimationFrame(loop) }
    })
    io.observe(R)
    const ro = new ResizeObserver(() => T.clientWidth !== k.W && measure())
    ro.observe(T)
    measure()
    document.fonts?.ready.then(measure)
    return () => { live = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect() }
  }, [n, titles])

  const goTo = (i) => {
    const R = rootRef.current, St = stickyRef.current
    if (!R || !St) return
    const r = R.getBoundingClientRect()
    const top = parseFloat(getComputedStyle(St).top) || 0
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({ top: r.top - top + (r.height - St.offsetHeight) * ((i + 0.5) / n), behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section ref={rootRef} className="ps-root" aria-labelledby={`${uid}-h`} style={{ height: `calc(100svh + ${(n - 1) * stepLength}svh)`, '--ps-k': Math.max(0.25, drawSpeed) }}>
      <div ref={stickyRef} className="ps-sticky">
        <div className="ps-inner">
          <h1 id={`${uid}-h`} className="ps-heading">{heading} <span>{headingMuted}</span></h1>

          <div ref={trackRef} className="ps-track">
            <svg width="0" height="0" className="ps-defs" aria-hidden="true">
              <filter id={`${uid}-goo`} x="-5%" y="-60%" width="110%" height="220%" colorInterpolationFilters="sRGB">
                <feGaussianBlur stdDeviation="5" />
                <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -13" />
              </filter>
            </svg>
            <svg ref={ticksRef} className="ps-ticks" strokeWidth={1} strokeLinecap="round" aria-hidden="true" />
            <div className="ps-goo" style={{ filter: `url(#${uid}-goo)` }} aria-hidden="true">
              {list.map((_, i) => <span key={i} ref={(el) => { bdotsRef.current[i] = el }} className="ps-bdot" />)}
              <span ref={neckRef} className="ps-neck" />
              <span ref={blobRef} className="ps-blob" />
            </div>

            <ol aria-label="Steps" className="ps-dots">
              {list.map((s, i) => (
                <li key={i}>
                  <button ref={(el) => { dotsRef.current[i] = el }} type="button" onClick={() => goTo(i)} aria-label={`Step ${i + 1}: ${s.title}`} className="ps-dot">{i + 1}</button>
                </li>
              ))}
            </ol>

            <span ref={pillRef} aria-hidden="true" className="ps-pill">
              <span ref={numRef} className="ps-num" />
              <span ref={nameRef} className="ps-name" />
              <span ref={oldRef} className="ps-name ps-old" />
            </span>
            <span ref={tipRef} aria-hidden="true" className="ps-tip" />
            <span ref={measureRef} aria-hidden="true" className="ps-measure">
              {list.map((s, i) => (
                <span key={i}><span className="ps-measure-dot" /><span className="ps-name-text">{s.title}</span></span>
              ))}
            </span>
          </div>

          <div aria-live="polite" className="ps-panel">
            {list.map((s, i) => {
              const on = i === active
              return (
                <article key={i} aria-hidden={!on} className={`ps-step${on ? '' : ' is-off'}`}>
                  <div className="ps-text" data-on={on}>
                    <span className="ps-badge">{i + 1}</span>
                    <h3><Words text={s.title} /></h3>
                    <p>{s.description}</p>
                  </div>
                  <div className={`ps-art-box${on ? ' is-on' : ''}`}>
                    <StepArt art={ART[i]} state={on ? 'on' : leaving === i ? 'out' : 'off'} uid={`${uid}-${i}`} />
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
