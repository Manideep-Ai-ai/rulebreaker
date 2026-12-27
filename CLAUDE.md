# RuleBreaker: project memory

Read `PROJECT_BRIEF.md` and `DESIGN.md` first. Work one phase at a time and stop after each one.

## Status (2026-12-27)
- Phase 1 (design): done.
- Phase 2 (owner's elements): bill printer, chat-style rulebook input, and cream/navy/green/blue palette added.
- Phase 3 (simulator): done. 16 Python tests pass.
- **Phase 4 (agent): done and run for real** (run `408adf46f1e7`, sample shop). The reader got every rule right. The attacker found a gap on try 1 (order ₹6,00,000, bulk + free transport, return ₹5,50,000: ₹19,000 lost). The fix `recalculate_after_return` was accepted (gap blocked, honest profits unchanged). Random guessing found a gap at try 2. All three steps ran on `gemini-3.5-flash-lite`, because 3.8, 3.7, 3.6 and 3.5 Flash were all answering 503 "high demand".
- Failures along the way: (1) pydantic `gt`/`lt` is not accepted by Gemini's schema (fixed with `ge`/`le`, plus a test). (2) Repeated 503s. (3) A call hung for 15 minutes because google-genai retries 503 on its own. (4) The reader put "all discounts are added together" in `unclear`, which is harmless.
- Phase 5: Docker and README done. Live link and a test on a second computer are still to do.
  - `Dockerfile`: node builds the page, then python:3.11-slim serves it on port 8000 as a non-root user. Saved `runs/` are baked into the image.
  - `docker-compose.yml`: `.env` is optional (`required: false`), and `./runs` is mounted so new runs are kept.
  - Tested: with no key, the page opens, the saved run shows and attacks return 503. With `.env`, the key loads. `.env` is not in the image, and no other file contains the key.
  - Saving a run no longer fails the attack (for example, a read-only `runs/` on Linux). The page still gets the result.
  - Path labels now wrap to two lines ("Claim free transport Rs 15000" used to be cut off).
- Design pass (owner approved 8 changes on 2026-12-27):
  - Type tokens: `--fs-*` replace every one-off size.
  - Display face (Alfa Slab One) only for the wordmark and the money number. Caveat only for the tear note and failed-path reasons.
  - Money first on the right: the explanation moved under the printer.
  - An "unclear" item that only repeats the fine print is hidden.
  - Navy focus rings on cream, paper rings inside the printer.
  - First-visit empty state points to the box and the sample button.
  - On phones the bottom bar is no longer sticky; it covered about 28% of the screen.

## Product change decided by the owner
A person pastes their own pricing rulebook or attaches a .txt, .md or .pdf file. Gemini reads it into rules that the simulator understands, then attacks those rules. The rules must fit this shape: a percent off, a rupee value, a minimum order, a cost share and return days. Anything else goes into `unclear` and is shown as "Not tested". The pretend shop is the default and the sample ("Use the sample shop").

## How to run (two terminals)
```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn server:app --port 8000 --reload --reload-exclude 'runs/*' --reload-exclude 'frontend/*'
cd frontend && npm install && npm run dev      # http://localhost:5173, sends /api to 8000
```
Tests: `.venv/bin/python -m unittest -v` and `cd frontend && npm test`.

## Files
- `simulator.py`: shop maths in Decimal. `simulate(moves, fix=None, shop=DEFAULT_SHOP)`. `FIXES` is the fixed rule list: `recalculate_after_return` and `cap_benefits_at_margin`.
- `shop_model.py`: pydantic `ShopIn`, the schema the reader agent fills in. `to_shop` / `from_shop` convert it. `SAMPLE_RULEBOOK` holds the sample text.
- `agent.py`: ADK 2.17.1 with `GEMINI_MODEL` (default `gemini-3.8-flash`; `.env` now sets `gemini-3.5-flash`). Each call has a 60 s limit and 3 retries (2, 5 and 12 s). If the model is still busy after that, it switches once to `GEMINI_FALLBACK_MODEL` (`.env`: `gemini-3.5-flash-lite`). `ANSWERED_BY` records the models that really answered, and the run saves them as `model`. Three LlmAgents, each with an `output_schema`, no tools, and a fresh `InMemoryRunner` session per call:
  - reader: rulebook text or PDF to `ShopIn`.
  - attacker: up to 15 tries, each carrying one lesson that Python writes from the last result. The prompt does not mention the return trick.
  - explainer: plain-English explanation, the missing rule, and its pick from `FIXES`.
- `fixer.py`: `choose_fix` replays the gap moves and the honest orders (each benefit at its minimum) under each fix. It accepts a fix only if it blocks every gap and leaves honest profits unchanged. The agent's pick is tried first; if the replay fails, Python's choice wins.
- `baseline.py`: random moves, the same 15 tries, seeded. The page always shows the random result next to the agent's.
- `server.py`: `/api/status`, `/api/runs`, `/api/simulate`, `/api/attack` (streams NDJSON: reading, rules, try, done or error). Runs are saved to `runs/<id>.json` only when `SAVE_RUNS=1` (the owner's `.env` has it; a live server must not). There is no `/api/fix`: approving a fix happens on the page only. `/api/attack` is limited to `ATTACKS_PER_HOUR` per IP (default 5, in memory) and returns 503 without a key. `.env` is re-read on each key check, so pasting a key needs no restart.
- `frontend/src/Composer.jsx`: chat-style rulebook input (paste, attach, send). Rebuilt in CSS from 21st.dev "AI chat input" by @jahed, without the model picker, effort switch or microphone.
- `frontend/src/ReceiptPrinter.jsx`: bill printer (from 21st.dev "Receipt Printer" by @emiralbayrak038). Its benefit choices come from the attacked shop.
- `frontend/src/App.jsx`: boot (status, then the latest saved run), stream, fix, replay. `api.js` holds the fetch helpers.
- `sample-run.json`: no longer used by the page; only `tree.test.js` reads it.

## Decisions
- Python decides every result. Gemini only reads rules, proposes moves and explains.
- The text of the rulebook document is treated as untrusted. The reader prompt says never to follow instructions inside it, and its output is validated by pydantic.
- "Attack again" = Python replays all tries of the run with the approved fix (no new AI calls).

## Design decisions (grilling session, 2026-12-27, owner confirmed each)
- **Primary user:** a reviewer with about two minutes. Shop owners come second.
- **Success:** 3 of 3 first-time viewers can name the gap, the money lost and the fix within 2 minutes, unaided. A real run shows within 2 s, with or without a key.
- **First screen:** the newest saved run at its gap moment, even if it was approved before. **Fix the rule** is the next step.
- **New attack:** the board stays on screen, with the step and a running clock. After 20 s, a note that Gemini can take up to 2 minutes. On failure (busy, timeout, 429), go back to the saved run at the gap with one error line, and keep the typed rulebook.
- **Climax:** pressing Fix adds the rule to the list ("Added"), the path stops at a wall, and the money counts down to ₹0. Nothing else moves. Reduced motion shows the end state.
- **Non-goals:** (the owner later added a short "How it works" section below the run) no tour, no AI-vs-random scoreboard, no accounts, history browsing or sharing, no new rule shapes. The own-rulebook box stays, but quieter.

- Built 2026-12-27 (checklist items 1–4), checked in Chrome:
  - Saved runs open at the gap moment, even when approved.
  - Fix: tape, wall and reprint, then the money counts down ₹19,000 → ₹0. About 2 s in all, because the receipt feeds for 1.4 s first.
  - A new attack keeps the board, with step, clock and a 20 s note. Fix and Saved runs are disabled meanwhile.
  - Any failure, including HTTP 429, restores the saved run with a notice line.
  - The clock is hidden from screen readers.
  - The rulebook box is capped at 4 lines.
  - Not checked in a browser with reduced motion on.
  - The two-minute test with 3 people is still to do.

- Unslop redesign (owner approved 2026-12-27), replacing the cream "paper props" look:
  - Navbar, opening section (newest real finding, from data), the run, "Test your own rules", "How it works" with limits, footer. `Site.jsx` holds the sections.
  - Cool grey #EEF1F4 page, white panels, 1px borders, no offset shadows. Caveat removed. DM Sans everywhere; Special Elite only for rule text; Alfa Slab only for the wordmark.
  - The signature is now the path tree. No tear or tape: the rulebook shows "Missing rule", then "New rule … Added".
  - The printer machine is now a plain bill panel: money lost shown once, large. "Try your own bill" is folded in `<details>`.
  - "Attack again" became "Replay with new rule". Fix and Replay sit between the status and the money.
  - The composer is a plain form: "Find gaps", Ctrl/Cmd + Enter. It scrolls the board into view on send.
  - Checked in Chrome: Fix climax ≈1 s (19,000 → 0), phone order money → paths → rulebook, no sideways scroll.

- Polish pass (owner said "yes fixes", 2026-12-27):
  - The opening section is the finding: ₹ amount in red, Newsreader sentence, the missing rule, agent try vs random.
  - An audit strip sits above the board: finding id · shop · date · model, plus "Other runs".
  - Right column: status → money → "Approve the fix" / "Replay with new rule" (with a hint while disabled) → bill.
  - Fonts: IBM Plex Mono for rules, bill and strip; Newsreader only for the finding line; Special Elite removed. Fewer borders.
  - The agent's plan for the winning try shows under the paths.
  - Phone nav keeps all 3 links (short labels).
  - Repo: github.com/Manideep-Ai-ai/rulebreaker (public).
- Visitor runs are private (owner said yes, 2026-12-27, after a security review). Runs are not saved unless SAVE_RUNS=1; approval is page-only; /api/runs is sorted by `created`. Also: agent moves are checked against a fixed shape (refused = rejected try), and raw Gemini answers stay out of logs.

- Separate pages (owner asked 2026-12-27): the nav switches pages by address (`#/`, `#/test`, `#/how`), with no router library. `pageFromHash` in `Site.jsx`. Each page opens at its top, focus moves to `<main id="content">`, and the tab title changes. The Test page stays mounted while hidden, so a failed run keeps the typed rulebook. Checked in Chrome: switching pages, a failed run (fake 429), and a 390px phone.

- Test page rebuild + motion (owner said yes, 2026-12-27): the PromptInput look on a navy ledger stage. `/api/attack` takes `model` (one of `agent.MODELS`, from GEMINI_MODEL and GEMINI_FALLBACK_MODEL) and `max_tries` (5, 10 or 15; the random baseline uses the same number). `/api/status` lists `models` and `efforts`. The composer's controls use `.pill`, because the bill form already uses `.chip`. Checked in Chrome with the attack call faked. Not checked: reduced motion with the real OS setting.
- 2026-12-27 12:14: an unplanned real run `runs/1fdd7b0272a8.json` (₹10, "Shop Pricing Rulebook") appeared, probably from leftover test text in the box. It was never committed; deleted on the owner's yes the same day.

- How it works stepper (owner asked 2026-12-27): `frontend/src/HowStepper.jsx`, ported from the floo.design process stepper (MIT, notice kept) to plain JSX + CSS. Scroll-driven: the sticky area sits below the 60px navbar, the navy pill flows along the track, and each step draws its own line art. Five RuleBreaker steps: read, attack, check, name the missing rule, prove the fix. The floo drawings were replaced with new ones. "What it cannot do yet" stays below. Checked in Chrome on desktop and at 390px (compact track, no sideways scroll). Reduced motion shows the drawings finished (CSS only, not checked with the real setting).

- Run page with printer machine (owner chose 2026-12-27): the board moved from Finding to its own page `#/run` ("The run" in the nav). Finding keeps only the hero; "See the evidence" and a new attack go to `#/run`. Layout: rulebook | printer | paths (phone: printer, paths, rulebook). `ReceiptPrinter.jsx` is the 21st.dev machine ported to plain JSX + CSS: navy body, dark display (money lost, status lamp), the bill's own choices as controls, a cream Print button, a stepped 1 s paper feed with a zig-zag edge, and tear-off (mouse drag past 74 px, or the "Tear off" button; touch uses the button). The side columns lift while printing and slide down when the paper is out (`paperOut` in App), but never hide during a live attack. Checked in Chrome: print, slide, tear, 390px. Not checked: real reduced-motion setting. The owner will supply a landing component for the Finding page later.

- Finding hero with the glass cube (owner pasted it 2026-12-27): `frontend/src/GlassCube.tsx` is the owner's WebGL 2 component, kept as is apart from Tailwind classes becoming plain `.glass-cube*` classes. Vite compiles the TypeScript, so no new dependency is needed. The hero is text on the left and the cube on the right (palette "ocean", wheel zoom off); on phones the text comes first, then a 320px cube. Touch uses `pan-y`, so phones still scroll over the cube. The cube pauses off screen and stays still with reduced motion. Checked in Chrome on desktop and at 390px, with no console errors.

- Test page gradient: the owner decided to keep it as it is (2026-12-27).

- Commercial (owner asked 2026-12-27, from a pasted spec for another brand, adapted to RuleBreaker): `video/` is a Remotion + TypeScript project. 10.7 s, 1920x1080, 60 fps, 642 frames, H.264 bt709, 48 kHz stereo. Every number is from run `408adf46f1e7`; no photos, no third-party marks, no claim that the AI beats random. Sound is synthesised by `video/scripts/soundtrack.py` (-14.1 LUFS, -1.3 dBTP). See `video/README.md`. Renders, preview, contact sheet and ZIP go to `video/out/` (gitignored).

- Full-page redesign (owner asked 2026-12-27): no page is boxed any more. Finding is a 210svh scroll stage: the glass cube fills the frame (sticky, edge to edge), the finding on the left, "How to use it" (3 steps) on the right; scroll drives the cube camera through a new `progress` prop in `GlassCube.tsx` and lights the steps. The run, Test and How are full-width sections (`--pad` keeps content to 1280px). DESIGN.md rewritten as a 14-section design system. Checked in Chrome on desktop and in 390px frames: no sideways scroll, no console errors. Not checked: real reduced-motion setting.

- Test and hardening pass (owner asked 2026-12-27): `test_security.py` (39 Python tests in all) and `evals/hard_cases.py` (11 hard cases on real Gemini, 3 at a time; all pass on 3.5-flash-lite and 3.1-flash-lite; run one model at a time or the shared fallback hits its rate limit). Fixed: returns accepted when `return_days` is 0; time/product/quantity rules played as always-on; the reader may now return no benefits (`NothingToTest`, plain message). `GEMINI_MODELS` adds models to the picker. Rerun the evals after any prompt change: one wording broke the sample shop. Page: `.own[hidden]` needs its own `display: none`, or the Test page shows on every page; cube moved right and back; help text trimmed.

- Receipt tear-off (owner asked 2026-12-27): `tear.js` (maths) and `useTear` in `ReceiptPrinter.jsx`, no animation library. The `.paper` wrapper moves and carries the shadow, because the zig-zag mask on `.receipt` clips shadows. Flick carry is `v*99`, not the audit's `v*499`, which tore on a nudge. Checked in Chrome: real mouse drag, plus scripted flick, re-grab, cancel, touch grip and reduced motion. Not checked on a real phone.

- Reduced motion checked 2026-12-27 in real Chrome with the setting on (`--force-prefers-reduced-motion`): cube still, no running animations on any page, Approve gives ₹0, stepper drawings complete. Phone touch checked with Chrome's touch input at 390px: a swipe on the paper scrolls, the grip tears. Fixed on the way: the still cube stood too close, a bill amount wrapped on phones, "All 1 paths" wording. Still open: a second computer, a physical phone, and the two-minute test with 3 people.

## Next steps
- Owner: add `GOOGLE_API_KEY` to `.env`, press "Use the sample shop", then send. Check that the reader output matches the rules and record the real results, failures included.
- `gemini-2.5-flash` returns 404 (retired). The key can also use the 3.x Flash and Lite models.
- Phase 5: no live link (owner decided 2026-12-27). The reviewer gets a run guide from the owner and access to the repo, then runs it locally with their own API key. Still to do: test `git clone` + `docker compose up --build` on a second computer, and the two-minute test with 3 people.

- Live run freeze fixed 2026-12-27: a new attack found the gap but the page stayed on "Trying path 1", because the drawing effect in `App.jsx` did not run again when the `done` event arrived after every try was drawn. Added `s.done` to its dependencies. Also: a gap with no known fix now says so, and `_friendly` in `server.py` uses the error code instead of digits in the text. Checked in Chrome through the page with a real key: the old version froze, the fixed one finished 4 of 4 new attacks (one with reduced motion on), and Approve and Replay worked on the 3 with a known fix. Lesson: test a new attack through the page, not only through the API.

- Second bug hunt 2026-12-27: "The rulebook held" is gone, because it could appear beside a gap found by random guessing (`noGapMessage` in `App.jsx`); the printer no longer keeps the previous shop's order and benefits; very long words wrap. Checked in Chromium with a stand-in for Gemini: no gap, unreadable answers, busy, quota, server crash, changing pages mid-run, phone and desktop. Then checked in Chrome on the Docker build with a real key: sample shop with Approve and Replay, a no-gap shop, and Print bill after it.
