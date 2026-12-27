# RuleBreaker: DESIGN.md

The design system for RuleBreaker. Use it to generate or critique any screen. Values are taken from `frontend/src/styles.css`; when this file and the CSS disagree, fix one of them, don't guess. Earlier versions of this file (decision history) are in git.

## 1. Purpose and scope

- Covers the web page in `frontend/`: Finding (`#/`), The run (`#/run`), Test your rules (`#/test`), How it works (`#/how`), navbar and footer.
- Also governs the commercial in `video/` for colour, type and honesty rules (section 11).
- Out of scope: the API (`server.py`), the simulator, emails, slides.

## 2. Product and user principles

- **Job:** show where a pricing rulebook leaks money, how much, and the one rule that closes it.
- **Primary user:** a reviewer with about two minutes. Shop owners, pricing and finance teams come second.
- **Success:** 3 of 3 first-time viewers name the gap, the money lost and the fix within 2 minutes, unaided. A real run shows within 2 s, with or without an API key.
- **Principles:**
  1. Evidence first. Every number on screen comes from a real saved run, computed by Python. Never a placeholder number.
  2. Honest. Always show random guessing next to the AI. Never claim the AI beats it.
  3. One climax. Approving the fix is the main moment; nothing else competes.
  4. Full pages, not boxes. Each page fills the screen edge to edge.
- **Brand personality:** clever, tense, exact. Never corporate, cute or busy.

## 3. Visual hierarchy and layout rules

- Every page is a full-page section: its background runs edge to edge. Only the content keeps to `--max` (1280px), using `--pad` = `max(--gap, (100% - --max) / 2 + --gap)`.
- Never wrap a page's content in a card, a rounded panel or a boxed container. Divide with full-height 1px column rules or full-width colour bands.
- The navbar is sticky, 60px tall, and always above page content (`z-index: 20`).
- **Finding:** the glass cube scene fills the whole first screen, with the cube just right of centre so it never covers the finding. The finding sits on the left (id, ₹ amount, sentence, missing rule, agent vs random, See the evidence). "How to use it" sits on the right (3 steps, Test your rules link). A soft light oval veil keeps the text readable over the cube.
- **The run:** rulebook | receipt printer | paths, on one white full-width page with column rules. The printer is the one object allowed to look like a thing, because it is a machine.
- **Test your rules:** one full-screen gradient stage, the box centred.
- **How it works:** one white full-screen scroll stepper, then a full-width navy band for "What it cannot do yet".
- Reading order on each page: the money, then the cause, then the action.

## 4. Token and visual-system guidance

| Token | Value | Use |
|---|---|---|
| `--bg` | #EEF1F4 | Page background |
| `--surface` | #FFFFFF | The run and How it works stages, button text on dark |
| `--ink` | #1C2B44 | Text, focus rings, the navy band |
| `--muted` | #5B6676 | Secondary text (5.9:1 on white) |
| `--line` | #C9D1DB | Hairlines and column rules |
| `--green` | #3F6B4F | Main actions, "Added", quiet path lines |
| `--blue` | #7FA3C7 | Small details only, never text |
| `--red` | #B3261E | Money lost and the winning path, nothing else |

- **Type:** DM Sans for everything. IBM Plex Mono for rule text, bills and the audit line. Newsreader only for the finding sentence. Alfa Slab One only for the "RuleBreaker" wordmark.
- **Sizes:** `--fs-xs` 12, `--fs-sm` 13, `--fs-md` 14, `--fs-base` 16, `--fs-lg` 20, `--fs-title` 28, `--fs-hero` clamp(32–52), `--fs-money` clamp(36–48), `--fs-figure` clamp(64–112). Don't add one-off sizes.
- **Spacing:** `--gap` clamp(16–28px). **Radius:** `--radius` 8px, for controls only (buttons, inputs, chips), never for page containers.
- **Elevation:** none on pages. Shadows only on the printer, its paper and the Test box.
- **Motion:** ease-out, no overshoot. Hover 120ms, press 80ms (1px sink; round buttons scale 0.94), menus 150–200ms, the box opens in 200–250ms. Page switches are instant. The bill is the one dragged object: it follows 1:1, resists past 120px, springs back without a bounce, and a flick tears it (`tear.js`).
- **3D:** only the glass cube (WebGL 2) is 3D. On Finding, scrolling drives its camera (half a turn, rising, pulling back mid-way) and lights the how-to steps in turn.

## 5. Component selection and usage rules

| Component | File | Use it for | Rule |
|---|---|---|---|
| Nav | `Site.jsx` | Page switching | 4 links; short labels under 520px; active link underlined |
| Stage hero | `Site.jsx` (`Hero`) | Finding page only | Built from the newest saved run; falls back to the pitch with no gap |
| GlassCube | `GlassCube.tsx` | Finding only | Decoration; `interactive={false}`, `wheelZoom={false}`, `progress` from scroll |
| Rulebook | `Rulebook.jsx` | The run, left | Shows "Missing rule" after a gap, "New rule … Added" after a fix |
| ReceiptPrinter | `ReceiptPrinter.jsx` | The run, middle | The screen shows money lost once; the bill proves it |
| PathTree | `PathTree.jsx` | The run, right | The signature; the winning path is red, failed paths fade with a reason |
| Composer | `Composer.jsx` | Test your rules | Paste, attach (+), model and effort, send; Ctrl/Cmd+Enter |
| HowStepper | `HowStepper.jsx` | How it works | Scroll-driven, 5 steps, line art per step |
| Button | `.btn`, `.btn.primary` | Actions | One primary (green) action per view |

- Don't add a component for something an existing one does.
- [NEEDS TEAM INPUT] the owner's own landing component, when it arrives: where it replaces or joins the stage hero.

## 6. Interaction states and behavior

- **Run states:** Ready (clean rulebook, ₹0) → Attacking (paths grow; step and running clock; a note after 20 s) → Gap found (Missing rule, red path, red money; saved runs open here) → Fixed (new rule "Added", path stops at a wall, money counts down to ₹0 in about 1 s).
- **Also design:** loading, no API key (attacks off, saved run still shown), error (back to the saved run with one notice line, typed rulebook kept), no gap found.
- **Buttons:** hover inverts to navy; press sinks 1px; a disabled button needs a hint only when the reason isn't obvious from the button beside it.
- **Focus:** a 2px navy ring, offset 2px; a cream ring inside the printer.
- **Keyboard:** everything reachable; Tear off has a button; the cube is not a tab stop on Finding.
- **Touch:** phones scroll over the cube; the paper tears from the grip strip at its bottom edge or with the button; the rest of it scrolls the page.

## 7. Content and microcopy guidance

- Plain, short, active, sentence case. Say what happened in rupees: "Gap found. No rule was broken, but the shop lost money."
- Name actions by what they do, and keep the name through the flow: "Approve the fix" → "Added"; "Replay with new rule".
- Errors say what happened and what to do next. They never apologise.
- Use the Indian rupee format (₹6,00,000) everywhere.
- Cut help text a first-time viewer can do without. Keep limits ("Not tested"), footnotes and errors.
- Never invent results, quotes or customers. Unknowns are "Not tested".

## 8. Accessibility requirements

- Target: WCAG 2.2 AA. [NEEDS TEAM INPUT] if a formal audit is required.
- Body text at least 4.5:1. Muted text only on white or `--bg`, or on the light veils on Finding.
- Never colour alone: red always comes with a label ("Gap", "Money lost") or a line style.
- Live status uses `role="status"` and `aria-live="polite"`; the running clock is hidden from screen readers.
- Each page has one `h1`; focus moves to `<main id="content">` on page change; there is a skip link.
- Reduced motion: no animation or transition; the cube stays still; all how-to steps show at full strength; final states shown.

## 9. Responsive behavior

- Breakpoints: 960px (Finding stacks: text, a full-width 62svh cube band, steps), 860px (The run stacks: printer, paths, rulebook), 520px (short nav labels).
- No sideways scrolling at 390px on any page.
- Full-bleed stays full-bleed on phones; content padding drops to `--gap`.

## 10. AI-specific UI patterns

- Say which model answered (audit line) and when Gemini is slow or busy.
- Split the work visibly: Gemini reads rules and plans tries; Python decides every number.
- Show uncertainty: rules the reader couldn't map are "Not tested", never dropped.
- Approving a fix is the user's decision, on their page only. It never changes a saved run.
- Uploaded rulebooks are untrusted text; the UI never renders them as HTML.

## 11. Anti-patterns and prohibited choices

- Boxed or carded page layouts, rounded page panels, dashboard card grids.
- Red for anything except money lost and the winning path.
- Purple gradients, neon glow, glassmorphism on UI chrome, emoji icons, more than two decorative stickers.
- A cream "paper" page background (rejected 2026-12-27 as an AI default).
- Fake numbers, fake testimonials, a claim that the AI beats random guessing.
- Third-party logos, brand marks or photos without a licence (also in `video/`).
- Looping animation outside the cube; motion that ignores reduced motion.

## 12. Canonical design references

- The live components: `frontend/src/*.jsx` and `styles.css`.
- The film: `docs/media/rulebreaker-commercial.mp4` (palette and tone in motion).
- Sources, ported to plain JSX + CSS: 21st.dev "Receipt Printer" (@emiralbayrak038), 21st.dev "AI chat input" / PromptInput (@jahed), floo.design process stepper (MIT, Andrii Boichuk), the owner's WebGL glass cube.
- [NEEDS TEAM INPUT] a Figma file or Storybook, if one is wanted.

## 13. Preflight checklist before generating UI

- [ ] Which page is this, and what is its one job?
- [ ] Does the page fill the screen edge to edge, with no wrapping card?
- [ ] Do the numbers come from a saved run, not typed in?
- [ ] Is red used only for money lost or the winning path?
- [ ] Is there exactly one primary action?
- [ ] Are only existing tokens and components used?
- [ ] What does it show while loading, with no key, on error, and with no gap?

## 14. Final UI QA checklist

- [ ] `npm run build` and `npm test` pass; no console errors.
- [ ] Checked in Chrome on desktop and at 390px; no sideways scroll.
- [ ] Keyboard only: every control is reachable, with a visible focus ring.
- [ ] Reduced motion on: final states shown, nothing moves.
- [ ] Text contrast is 4.5:1 or better, including over the cube.
- [ ] The navbar stays above page content while scrolling.
- [ ] The random-guessing result is visible next to the AI's.
- [ ] Copy is plain, in sentence case, and names the real page ("The run", not "Finding").
