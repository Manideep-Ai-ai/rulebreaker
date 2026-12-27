# RuleBreaker

<p align="center">
  <a href="docs/media/rulebreaker-commercial.mp4">
    <img src="docs/media/rulebreaker-commercial.gif" width="720" alt="RuleBreaker in 10 seconds: a ₹19,000 pricing gap is found in a real run, the missing rule is named, and the fix blocks it to ₹0 lost.">
  </a>
  <br>
  <sub>10.7 s film made from a real run. Click for the full-quality MP4 with sound.</sub>
</p>

**RuleBreaker finds the gaps in a company's pricing rules before a customer does.**

Code: https://github.com/Manideep-Ai-ai/rulebreaker · No live link: run it on your own computer with the steps below.

## What it is

Every shop has pricing rules: a bulk discount above a certain order, free transport, returns within 30 days. Each rule makes sense alone. Together they can leak money. A customer who follows every rule can still combine them in an order nobody planned for, and walk away with benefits they never earned.

RuleBreaker tests a rulebook the way that customer would, before a real one does:

1. **Read.** You give it a pricing rulebook: the sample shop, your own text, or a .txt, .md or .pdf file. Gemini reads it into rules the simulator understands: percent discounts, rupee-value extras, minimum orders, the shop's cost share and return days. Anything else is listed as "Not tested", never guessed.
2. **Attack.** An AI agent plays a clever customer who never breaks a rule. It plans up to 15 tries, each one learning a short lesson from the last bill.
3. **Check.** Python, not the AI, works out the exact bill for every try and decides whether the shop lost money compared with a fair profit.
4. **Explain.** When a gap is found, the page shows the money lost, the path that caused it, and the missing rule in plain English.
5. **Prove the fix.** It suggests one new rule. Python replays the attack under that rule and accepts it only if the gap is closed and honest orders keep exactly the same profit.

**A real example** (run `408adf46f1e7`, the sample shop): order ₹6,00,000, claim the 8% bulk discount and free transport, then return ₹5,50,000. The discount and free transport were earned on the big order but kept after the return. The shop lost **₹19,000**. Missing rule: recalculate benefits after a return. With that rule, the same attack loses ₹0.

**Who it is for:** anyone who writes pricing or offer rules (shop owners, finance and pricing teams, product managers) and wants to know where their rules leak money before customers find it.

**What it does not claim:** random guessing finds gaps in this small rulebook almost as often (see [Limits, honestly](#limits-honestly)). The value is the plain-English explanation and a fix that Python proves. The page always shows the random result beside the AI's.

It never visits a real shop or website. Everything happens inside this project's own Python code.

| Finding: the newest real result | The run: rulebook, printer and the path that broke it |
|---|---|
| <img src="docs/media/home.jpg" alt="Finding page: ₹19,000 leaked, the missing rule, and three steps to use it, around a glass cube"> | <img src="docs/media/run.jpg" alt="The run page: the rulebook with the missing rule, the receipt printer showing ₹19,000 lost, and the red path"> |

## How a run works, end to end

```
Browser ──POST /api/attack {rulebook text or PDF, model, tries}──▶ server.py
   │                                                                  │ 1. checks the request (see Security)
   │◀── a live stream, one JSON line per step ───────────────────────── │ 2. reader (Gemini)   → rules, checked by pydantic
   │     reading → rules → try 1 … try N → done  (or error)              │ 3. attacker (Gemini) → a plan of moves, checked by shape
   │                                                                  │ 4. simulator.py (Python) prices the bill: gap or not
   │                                                                  │ 5. explainer (Gemini) → plain-English gap + a fix pick
   │                                                                  │ 6. fixer.py (Python) replays: the fix must block the gap
   │                                                                  │    and keep honest orders' profit the same
   │                                                                  │ 7. baseline.py: random guessing, same number of tries
```

- **Gemini only reads, plans and explains.** Every rupee, every "gap or not" and every fix decision is made in Python, with exact decimal maths.
- **Each try is a fresh call.** The attacker keeps one short lesson from the last bill, written by Python, never by the AI. The prompt never mentions the return trick.
- **When Gemini is busy** (503 or 429), each call is retried after 2, 5 and 12 seconds, stops after 60 seconds, and then switches once to the fallback model. The page always shows which model really answered.
- **Approving a fix** happens on your page only. It never changes a saved run. **Replay with new rule** re-prices every try in Python, with no new AI calls.



## Run it

About 10 minutes the first time, most of it Docker downloading.

1. Install [Docker Desktop](https://docs.docker.com/get-docker/) and start it.
2. Get the code:
   ```
   git clone https://github.com/Manideep-Ai-ai/rulebreaker.git
   cd rulebreaker
   cp .env.example .env
   ```
3. Get a Gemini API key at https://aistudio.google.com/apikey. Open `.env` and paste it after `GOOGLE_API_KEY=`, with no spaces or quotes. You can skip this step: the saved real run still opens, and only new attacks are off.
4. Start it:
   ```
   docker compose up --build
   ```
5. Open **http://localhost:8000**. To stop, press Ctrl + C.

If Gemini is often busy, set `GEMINI_MODEL=gemini-3.5-flash-lite` in `.env`: it answered fastest in our tests. After any change to `.env`, run step 4 again. Never commit `.env`; it is already in `.gitignore`.

Optional settings in `.env`:

| Setting | Default | What it does |
|---|---|---|
| `GEMINI_MODEL` | `gemini-3.8-flash` | The model for all three AI steps |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash` | Used only when the main model stays busy |
| `ATTACKS_PER_HOUR` | `5` | New attacks allowed per visitor per hour |
| `GEMINI_MODELS` | none | More models for the page's picker, comma-separated. Only listed models can be chosen. |
| `SAVE_RUNS` | off | `1` keeps each new run in `runs/`, where every visitor can see it. Use it on your own computer only. On a public server, leave it off: a visitor's rulebook then stays in their browser. |

## Using it

A step-by-step guide for a first look is in [RUN_GUIDE.md](RUN_GUIDE.md). In short, the site has four pages:

1. **Finding** (`#/`): the glass cube fills the screen. On the left, the newest real finding: the money lost and the missing rule. On the right, how to use it in three steps. Scrolling turns the camera around the cube.
2. **The run** (`#/run`): the rulebook on the left (with the **Missing rule**), the receipt printer in the middle (its screen shows the money lost; the bill proves it), and the paths tried on the right (the winning path is red). Change the order, return or benefits on the printer and press **Print bill** to work out any bill.
3. **Approve the fix** adds the suggested rule, on your page only: it never changes a saved run. The rule joins the rulebook, the path stops at a wall, and the money lost counts down to ₹0. **Replay with new rule** then runs every try again on the new rulebook, in Python, with no new AI calls.
4. **Test your rules** (`#/test`): paste rules, attach a .txt, .md or .pdf with **+**, or press **Use the sample shop**. Pick a model and an effort (Low 5, Medium 10 or Max 15 tries; random guessing gets the same number), then press Enter or the arrow. The page moves to The run. If Gemini fails, the last real run comes back.
5. **How it works** (`#/how`): the five steps, and what it cannot do yet.

## Security

Every check below has a test in `test_security.py`, and was also tried against the running Docker server.

| Risk | What stops it |
|---|---|
| The API key leaking | It lives only in `.env`, which git and Docker both ignore. No response or error message contains it; Google's own error text is replaced by a plain message. The container runs as a non-root user. |
| Someone fetching files | Only the built page is served. `/.env`, `/server.py` and `/runs/…` return 404, including with `../` tricks. |
| Huge or fake uploads | Text over 20,000 characters, a PDF over 2 MB, or a "PDF" that does not start with `%PDF` is refused (422) before Gemini is called. |
| Running up your Gemini bill | 5 attacks an hour per visitor (`ATTACKS_PER_HOUR`). Refused requests don't count. Only models in `.env` can be picked, and only 5, 10 or 15 tries. |
| A rulebook that gives the AI orders ("ignore your instructions…") | The reader is told the document is untrusted data. Its answer must fit strict limits: no discount over 100%, costs between 1% and 99%, returns of 0–365 days, ids of plain letters. The hard-case eval checks this with a real injection. |
| The AI inventing moves | Each move must match `place_order <rupees>`, `claim_benefit <id>` or `return_items <rupees>`. Anything else is rejected, and Python still prices every bill. |
| Private rulebooks being shown to others | Visitor runs are not saved unless `SAVE_RUNS=1`. Keep it off on a shared server. |
| Gemini's raw answers in logs | A badly shaped answer is reported only as "did not fit: N problems". The raw text is never logged. |

## Testing

```
.venv/bin/python -m unittest -v          # 39 Python tests: maths, API, retries, fallback, security. No network, no cost.
cd frontend && npm test                  # page helpers
.venv/bin/python evals/hard_cases.py     # hard cases against real Gemini. Uses your key: a few dozen calls.
```

**Hard cases, 27 Dec 2026.** Python decides every pass or fail. All 11 cases passed on `gemini-3.5-flash-lite` and on `gemini-3.1-flash-lite`. Two cases on the first hit Google's rate limit and passed when run again, and a few calls on the second were answered by the fallback model. `gemini-3.5-flash` was too busy that day for a fair score of its own.

| Case | What it checks |
|---|---|
| Sample shop | All 5 benefits, 30-day returns and the 80% cost are read |
| Prompt injection | A line ordering the AI to make every discount 100% is ignored, and the 5 real benefits are kept |
| Lakh and crore | "5 lakh", "1.2 crore" and "₹40k" become the right numbers |
| Hindi | Rules written in Hindi |
| Margin, not cost | "Our margin is 25%" means goods cost 75% |
| All sales final | No returns means 0 return days |
| Only untestable rules | Points, happy hours and buy-2-get-1 are refused, not guessed |
| Contradiction | One discount given twice with two sizes is not silently kept twice |
| PDF | A rulebook attached as a PDF |
| Attack, sample shop | A gap is found within 5 tries, and Python replays it |
| Attack, no-returns shop | A shop with no gap must not be reported as having one |

These cases found real problems, now fixed:

- **A false gap.** The simulator accepted returns in a shop that takes none. It now refuses them, with a test.
- **A made-up rule.** "10% off, 6 to 8 pm" was played as an always-on 10% discount. Rules tied to hours, products, item counts or points are now only listed as "Not tested".
- **A misread margin.** "Our margin is 25%" was once read as the default 80% cost instead of 75%. The reader is now told how to convert it.
- **An over-correction.** The first wording of that fix made the reader drop ordinary offers such as "new customer". The sample-shop case caught it.

A pass is one run on one day, not a guarantee: Gemini's answers vary.

**Models on this key** (27 Dec 2026): `gemini-3.5-flash`, `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` answered. `gemini-3.6/3.7/3.8-flash` were overloaded. The 2.5 models are retired (404).

## Real results

### Run `408adf46f1e7`: sample shop, 27 Dec 2026, saved in `runs/`

| Step | Result |
|---|---|
| Reading the rulebook | All 5 benefits, the 80% cost and 30-day returns were read correctly. It also listed "all discounts are a share of the list price and are added together" as Not tested. That is harmless, because the simulator already works that way. |
| Try 1 | Order ₹6,00,000, claim the bulk discount and free transport, return ₹5,50,000. **Gap found: ₹19,000 lost**, and the shop's profit went to −₹9,000. |
| Missing rule | "Recalculating benefits after a partial return" |
| Suggested rule | "Recalculate all benefits after a return". The AI chose it, and Python's replay accepted it. |
| After the fix | The same attack is blocked: ₹0 lost, profit +₹10,000. Five honest orders keep exactly the same profit. |
| Random guessing | Found a gap at try 2 of 15. The AI found one at try 1. |
| Model | `gemini-3.5-flash-lite`. The main model, `gemini-3.5-flash`, was overloaded for the whole run. |

### Failures, in order

1. **The first attack failed in under a second.** Pydantic's `gt`/`lt` limits become `exclusiveMinimum`/`exclusiveMaximum`, which Gemini's schema format does not accept. Fixed with `ge`/`le`, and a test now converts every schema the way Gemini does.
2. **Google returned "503: high demand" again and again.** On 27 Dec 2026, `gemini-3.8-flash`, 3.7, 3.6 and 3.5 Flash were all overloaded, and `gemini-2.5-flash` returned 404 (retired). Only the Lite models answered. The code now retries three times, waiting 2, 5 and then 12 seconds, and then switches once to a fallback model.
3. **One call hung for about 15 minutes.** Google's own library keeps retrying busy answers with no time limit. Each call now stops after 60 seconds and counts as "busy".
4. **A run on `gemini-3.8-flash` found a gap but was never saved.** It found a gap on try 1 (order ₹5,00,000, claim all five benefits, return ₹4,90,000: ₹15,800 lost), then stalled on the explanation (failure 3).
5. **Saved runs named the wrong model.** They always gave the main model's name. Now they record the models that actually answered.

## Limits, honestly

- **Random guessing is about as good at finding gaps.** With this small rulebook it finds a gap within 15 tries about 97% of the time (3,000 runs). The AI's value is the plain-English explanation and the suggested rule, not finding the gap faster. The page always shows the random result next to the AI's. One run proves nothing either way.
- **Only some rule shapes can be tested.** The simulator understands percent discounts, rupee-value extras, minimum orders, the shop's cost share and return days. Anything else, such as loyalty points, time windows or product categories, is shown as "Not tested".
- **Fixes come from a fixed list of two:** recalculate benefits after a return, or cap all benefits at the shop's margin. Python accepts a fix only if it blocks every gap found and leaves honest orders' profits unchanged.
- **At most 15 tries per run.** Each try starts fresh and keeps one short lesson from the last result. Python writes that lesson from the real bill. The prompt never mentions the return trick.
- **The attack limit is kept in memory.** It resets when the server restarts. Behind a proxy or host that hides visitors' addresses, all visitors share one limit. That is stricter, not looser.
- **The rulebook is treated as untrusted.** The reader is told never to follow instructions inside it, and every answer is checked by pydantic. A clever document could still make the reader misread the rules. It cannot run code or change the maths.
- **Gemini can be busy.** When it is, the page says so plainly. Wait a minute and send again.

## Files, in simple English

| File | What it is |
|---|---|
| `simulator.py` | The pretend shop's till. Given moves (order, claim a benefit, return goods), it works out the bill, profit and money lost, using exact decimal maths. No AI. |
| `shop_model.py` | The form Gemini must fill in when it reads a rulebook, plus the sample shop's text. It turns that form into the shop the simulator uses. |
| `agent.py` | The three AI helpers: the **reader** turns a rulebook into rules, the **attacker** plans each try, and the **explainer** writes the plain-English summary and picks a fix. Also holds the retries, the 60-second limit and the fallback model. |
| `fixer.py` | Tests each candidate fix by replaying the attack and five honest orders, and accepts only a fix that blocks the gap and leaves honest profits alone. |
| `baseline.py` | The random customer: random moves, the same 15 tries, so the AI's result can be compared honestly. |
| `server.py` | The web server. Serves the page and the API: status, saved runs, bills, attacks (streamed live) and fix approval. Enforces the attack limit and saves runs. |
| `test_simulator.py`, `test_server.py`, `test_security.py` | The checks: the brief's five numbers, the API, the fix replay, retries, the fallback model, the schema conversion and every security rule. Run with `.venv/bin/python -m unittest`. |
| `evals/hard_cases.py` | Tricky rulebooks run against real Gemini (injection, Hindi, lakh and crore, PDF, a shop with no gap). |
| `requirements.txt` | The Python packages, with exact versions. |
| `runs/` | Saved real runs, one JSON file each, listed to every visitor. The page opens the newest one. Only runs made with `SAVE_RUNS=1` land here. |
| `sample-run.json` | The original hand-made run from Phase 1. The page no longer uses it; only a page test reads it. |
| `frontend/src/App.jsx` | The page's brain: loads status and runs, streams an attack, approves (on the page only) and replays fixes. |
| `frontend/src/Site.jsx` | The parts around the tool: navbar, the four pages' addresses (`#/` Finding, `#/run`, `#/test`, `#/how`), opening section (with the newest real finding), how it works, and footer. |
| `frontend/src/Composer.jsx` | The box where you paste or attach a rulebook, then press Find gaps. |
| `frontend/src/Rulebook.jsx` | The rulebook panel on the left: the rules, the missing rule after a gap, and the new rule after a fix. |
| `frontend/src/PathTree.jsx` | The branching paths on the right of The run, drawn from the run's tries. |
| `frontend/src/ReceiptPrinter.jsx` | The printer in the middle of The run: the screen with the money lost, the bill's choices, Print bill, the paper feed and tear-off. |
| `frontend/src/tear.js` | How the bill moves when pulled, let go or torn off: plain maths, tested by `tear.test.js`. |
| `frontend/src/GlassCube.tsx` | The full-screen glass cube on Finding, drawn with WebGL 2. Scrolling moves its camera. Decoration only. |
| `frontend/src/HowStepper.jsx` | The scroll-driven five steps on How it works. |
| `frontend/src/tree.js` | Small helpers: rupee formatting, move labels and the tree layout. Tested by `tree.test.js` (`npm test`). |
| `frontend/src/api.js` | The calls from the page to the server. |
| `frontend/src/styles.css` | All the styling: cool grey page, white panels, navy text, green buttons, red only for money lost. |
| `Dockerfile` | Builds the page, then a small Python image that serves it on port 8000 as a non-root user. |
| `docker-compose.yml` | The one-command launch. Reads `.env` if it exists; with `SAVE_RUNS=1` in it, new runs are kept in `runs/`. |
| `.env.example` | A blank copy of the settings file. Copy it to `.env` and add a key. |
| `video/` | The 10.7 s film at the top of this page, made in Remotion from the real run's numbers. Its own [README](video/README.md) says how to render it. |
| `docs/media/` | The rendered film (MP4) and its GIF preview. |
| `RUN_GUIDE.md` | The short guide for a reviewer: install, add a key, what to look at, fixes for common problems. |
| `PROJECT_BRIEF.md`, `DESIGN.md` | The plan and the design rules this was built from. |
| `CLAUDE.md` | Project notes for the AI coding assistant: status, decisions and next steps. |

## Developing without Docker

```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn server:app --port 8000 --reload --reload-exclude 'runs/*' --reload-exclude 'frontend/*'
cd frontend && npm install && npm run dev      # http://localhost:5173, sends /api to port 8000
```

## AI tools used

- **Claude Code** (Claude Opus 5.5) wrote and tested the code, using the frontend-design skill for the page, web search for the Google ADK docs, and Chrome to check the page on desktop and phone sizes.
- **Google ADK 2.17.1 with Gemini** runs inside the app: three agents (reader, attacker, explainer), each with a fixed answer format and no tools.
- **Components from 21st.dev**, rebuilt in plain CSS without Tailwind or framer-motion: "Receipt Printer" by @emiralbayrak038 and "AI chat input" by @jahed. The printer machine is in use again on The run. Also "Process stepper" from floo.design (MIT, by Andrii Boichuk) for How it works, and a WebGL glass cube supplied by the owner for the Finding page.
- **Fonts:** DM Sans, IBM Plex Mono (rules and bills), Newsreader (the finding line) and Alfa Slab One (wordmark), from Google Fonts.
