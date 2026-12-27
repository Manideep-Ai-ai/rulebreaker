# RuleBreaker commercial

A 10.7-second motion piece for RuleBreaker, made with Remotion, React and TypeScript.
Every number on screen comes from the real run `runs/408adf46f1e7.json`:

| Fact | Value |
|---|---|
| Winning path | order ₹6,00,000 → bulk discount 8% → free transport → return ₹5,50,000 |
| Money lost | ₹19,000 (profit −₹9,000 against a fair ₹10,000) |
| Agent / random | gap found at try 1 / try 2, of 15 |
| Missing rule | recalculate benefits after a return |

Output: 1920×1080, 60 fps, 642 frames (0–641), H.264, Rec.709, stereo AAC at 48 kHz.

## Run it

Needs Node 20+ and ffmpeg. The first render downloads Remotion's headless Chrome.

```
npm install
npm run studio      # live preview in the browser, scrub frame by frame
npm run render      # out/rulebreaker-commercial.mp4
npm run preview     # out/preview-960.mp4 (half size, quick to share)
npm run sheet       # out/contact-sheet.png: 24 QC frames from the render
npm run audio       # rebuild public/audio/soundtrack.wav (needs python3 + numpy)
```

One frame: `npx remotion still RuleBreakerCommercial out/frame.png --frame=300`.

## Storyboard

| Time (s) | Scene | File |
|---|---|---|
| 0 – 2.1 | Hourglass folds, starburst, "rule" + "breaker" join, "finds pricing gaps", tickers | `scenes/Opening.tsx` |
| 1.9 – 4.1 | ₹19,000 in red, blue blocks, the four moves as pills, the cursor clicks the return: the gap | `scenes/Amount.tsx` |
| 3.6 – 5.65 | Receipt paper sky, rulebook and bill cards swap, "python checks every rupee", true sums | `scenes/Paper.tsx` |
| 5.55 – 6.2 | The "R" coin | `scenes/Mark.tsx` |
| 6.2 – 7.05 | Capsule pattern: read, attack, fix | `scenes/Pattern.tsx` |
| 6.9 – 7.55 | Five strips: rule, path, bill, missing rule, the wall "Gap blocked · ₹0 lost" | `scenes/Strips.tsx` |
| 7.5 – 8.75 | Four cards: money lost, tries, split of work, rulebook. "Pricing rules, tested" | `scenes/Dashboard.tsx` |
| 8.4 – 10.7 | Token trail, then the RuleBreaker wordmark holds | `scenes/Trail.tsx` |

Timing lives in `src/config.ts` (`T`), colours in `C`, eases and springs in `src/anim.ts`.
All motion is computed from the frame number, and randomness is seeded, so every render is identical.

## Assets and licences

- Graphics: all drawn in code for this piece. No photos, stock or third-party logos.
- Fonts (SIL Open Font License, from @fontsource, in `public/fonts`): DM Sans, IBM Plex Mono, Alfa Slab One.
- Sound: `scripts/soundtrack.py` synthesises every sound with numpy. No samples. Mastered to about −14 LUFS, true peak below −1 dBTP.
- Remotion is free for individuals and companies of up to 3 people; larger companies need a company licence (remotion.dev/license).
