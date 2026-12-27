# RuleBreaker

Code: https://github.com/Manideep-Ai-ai/rulebreaker · No live link: run it on your own computer with the steps below.

**RuleBreaker finds the gaps in a company's pricing rules before a customer does.**

You give it a pricing rulebook: the sample shop, your own text, or a .txt, .md or .pdf file. An AI agent plays a clever customer who never breaks a rule. It looks for a gap the rulebook doesn't cover. Python works out the bill for every try and decides whether the shop lost money. When a gap is found, the page shows the money lost, explains the gap in plain English and suggests one new rule. Python then replays the attack under that rule to prove the gap is closed.

It never visits a real shop or website. Everything happens inside this project's own Python code.

## Run it

You need [Docker](https://docs.docker.com/get-docker/).

```
git clone <repo link> rulebreaker
cd rulebreaker
docker compose up --build
```

Then open **http://localhost:8000**.

- **Without a key:** the page still opens. It shows the saved real runs, and you can still work out any bill. Only **Find gaps** (a new attack) is switched off.
- **With a key:** copy `.env.example` to `.env` and paste a Gemini key after `GOOGLE_API_KEY=` (get one at https://aistudio.google.com/apikey). Run `docker compose up --build` again. Never commit `.env`; it is already in `.gitignore`.

Optional settings in `.env`:

| Setting | Default | What it does |
|---|---|---|
| `GEMINI_MODEL` | `gemini-3.8-flash` | The model for all three AI steps |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash` | Used only when the main model stays busy |
| `ATTACKS_PER_HOUR` | `5` | New attacks allowed per visitor per hour |
| `SAVE_RUNS` | off | `1` keeps each new run in `runs/`, where every visitor can see it. Use it on your own computer only. On a public server, leave it off: a visitor's rulebook then stays in their browser. |

## Using it

The page opens on the newest saved run, at the moment the gap was found.

1. **The run:** the rulebook on the left (with the **Missing rule**), the paths tried in the middle (the winning path is red), and the money lost with the bill that proves it on the right.
2. On **Test your rules**, the box opens when you click it. Pick a Gemini model (only the ones in `.env`), an effort (Low 5, Medium 10 or Max 15 tries; random guessing gets the same number), attach a file with **+**, and press Enter or the arrow.
3. **Approve the fix** adds the suggested rule, on your page only: it never changes a saved run. The rule joins the rulebook, the path stops at a wall, and the money lost counts down to ₹0.
3. **Replay with new rule** runs every try again on the new rulebook. Python does this without new AI calls.
4. **Try your own bill** (under the bill) lets you type any order, benefits and return, and see the bill.
5. **Test your own rules:** paste rules, attach a file, or press **Use the sample shop**, then **Find gaps** (or Ctrl/Cmd + Enter). The board stays on screen while Gemini works. If it fails, the last real run comes back.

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
| `test_simulator.py`, `test_server.py` | The checks: the brief's five numbers, the API, the fix replay, retries, the fallback model and the schema conversion. Run with `.venv/bin/python -m unittest`. |
| `requirements.txt` | The Python packages, with exact versions. |
| `runs/` | Saved real runs, one JSON file each, listed to every visitor. The page opens the newest one. Only runs made with `SAVE_RUNS=1` land here. |
| `sample-run.json` | The original hand-made run from Phase 1. The page no longer uses it; only a page test reads it. |
| `frontend/src/App.jsx` | The page's brain: loads status and runs, streams an attack, approves (on the page only) and replays fixes. |
| `frontend/src/Site.jsx` | The parts around the tool: navbar, the three pages' addresses (`#/` Finding, `#/test`, `#/how`), opening section (with the newest real finding), how it works, and footer. |
| `frontend/src/Composer.jsx` | The box where you paste or attach a rulebook, then press Find gaps. |
| `frontend/src/Rulebook.jsx` | The rulebook panel on the left: the rules, the missing rule after a gap, and the new rule after a fix. |
| `frontend/src/PathTree.jsx` | The branching paths in the middle, drawn from the run's tries. |
| `frontend/src/ReceiptPrinter.jsx` | The right panel: money lost, the bill that proves it, and "Try your own bill". (The name is left over from the printer design.) |
| `frontend/src/tree.js` | Small helpers: rupee formatting, move labels and the tree layout. Tested by `tree.test.js` (`npm test`). |
| `frontend/src/api.js` | The calls from the page to the server. |
| `frontend/src/styles.css` | All the styling: cool grey page, white panels, navy text, green buttons, red only for money lost. |
| `Dockerfile` | Builds the page, then a small Python image that serves it on port 8000 as a non-root user. |
| `docker-compose.yml` | The one-command launch. Reads `.env` if it exists; with `SAVE_RUNS=1` in it, new runs are kept in `runs/`. |
| `.env.example` | A blank copy of the settings file. Copy it to `.env` and add a key. |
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
- **Components from 21st.dev**, rebuilt in plain CSS without Tailwind or framer-motion: "Receipt Printer" by @emiralbayrak038 and "AI chat input" by @jahed. Both were later simplified: the printer machine became a plain bill panel, and the chat box became a plain form.
- **Fonts:** DM Sans, Alfa Slab One (wordmark) and Special Elite (rulebook text), from Google Fonts.
