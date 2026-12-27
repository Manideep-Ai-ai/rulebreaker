# RuleBreaker: design

This is a starting point. Lines marked **[MINE]** are for me to fill in or change.

## Feeling
Like: clever, tense, handmade. Never like: corporate, cute, busy.
It should look related to my portfolio (manideepreddy.website), but calmer: paper, labels and arrows, very few stickers.

## The screen

Changed 2026-12-27 by owner ("audit report, not costume"): one scrolling page with sections.
Changed again 2026-12-27 by owner: one page per nav link instead of scrolling. Finding (`#/`: the opening finding), The run (`#/run`: rulebook | receipt printer | paths; the sides slide down when the bill feeds out), Test your rules (`#/test`), How it works (`#/how`). Each opens at its top; the active link is underlined. Sending a rulebook goes to The run to watch it.

| Section | Shows |
|---|---|
| Navbar | RuleBreaker · The run · Test your rules · How it works |
| Opening | What it does in one sentence, and the newest real run's finding (from data) |
| The run, left | The shop's rulebook as a plain document panel. After a gap: "Missing rule". After Fix: the new rule, marked "Added" |
| The run, middle | The paths tried, growing like branches. **This is the signature.** |
| The run, right | Saved runs, status, Fix the rule / Replay with new rule, money lost (once, large), the bill, and "Try your own bill" (folded) |
| Test your own rules | The rulebook box: paste or attach, Find gaps |
| How it works | Scroll-driven stepper (HowStepper.jsx, from floo.design, MIT): read, attack, check, name the missing rule, prove the fix, each with its own line drawing; honest limits below |
| Footer | Gemini reads and plans; every rupee is calculated in Python |

On a phone the run stacks as: money lost, paths, rulebook.

## Colour
| Use | Colour |
|---|---|
| Background | #EEF1F4 cool grey |
| Panels | #FFFFFF |
| Main text | #1C2B44 navy |
| Secondary text | #5B6676 |
| Borders | #C9D1DB |
| Green | #3F6B4F (main buttons, quiet path lines, "Added") |
| Money lost only | #B3261E red |

Changed 2026-12-27 by owner: cream was replaced with cool grey and white panels, because the cream page with paper props read as an AI default. Earlier: cream #F1EADB, before that soft green #AFC6A9.
No offset shadows, glass, blur or gradients. Panels use a 1px border and 8px corners.

Use red for nothing except money lost and the winning path. Never rely on colour alone: also change the label or line style.
**[MINE]** changes:

## Type
DM Sans for everything. Alfa Slab One only for the "RuleBreaker" wordmark. Special Elite only for the rulebook's own rule text, because it is a document. No handwriting font (Caveat was removed 2026-12-27).
**[MINE]** changes:

## Four states
1. **Ready:** clean rulebook, no paths, ₹0 lost.
2. **Attacking:** paths grow one by one. Failed paths fade and show why they failed.
3. **Gap found:** the rulebook shows "Missing rule". The path turns red. Money lost shows the amount in red. Saved runs always open here.
4. **Fixed:** the new rule joins the list, marked "Added". The same path stops at a wall. Money lost counts down to ₹0.

Also design: loading, no key, error, and "no gap found".

## Motion
Pressing Fix the rule is the main moment: about 1 second (the bill settles, then the money counts down). Paths take about 0.4 seconds each. Nothing loops. With reduced motion, show the final state.

## Words on screen
Plain and short. "Gap found. No rule was broken, but ₹32,000 was lost."

## Never
Dashboard card grids, purple gradients, glowing effects, emoji icons, fake numbers, or more than two stickers.

## My elements [MINE]
| Element | File | Where it goes |
|---|---|---|
| | | |

## References [MINE], up to 5
| Image | The one thing I am taking from it |
|---|---|
| | |

## Test page and motion (owner approved 2026-12-27)
- Test your rules sits on a soft gradient (owner asked, 2026-12-27): blue top left, green top right, a cream-to-amber glow rising behind the box, with a faint ledger grid and navy text. It replaces the first navy stage. The box is rebuilt from the 21st.dev PromptInput: a pill that opens on click, a Gemini model picker, an effort switch (5 / 10 / 15 tries), + to attach, a file tab that slides up behind the box, a round send button. No microphone. No pink gradient.
- Motion: ease-out everywhere, no overshoot. Hover 120 ms, press 80 ms (1 px sink; round buttons scale 0.94), the box opens in 200–250 ms, the menu in 150–200 ms with a sliding highlight. Bill entrance 200 ms / 4 px. "Added" highlight fades over 600 ms. Replays are capped at about 4 s. Page switches stay instant.
