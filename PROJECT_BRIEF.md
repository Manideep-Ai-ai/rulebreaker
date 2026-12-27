# RuleBreaker: project brief

Read this file and `DESIGN.md` fully before writing code. Work one phase at a time and stop after each phase so I can check it.

## 1. The idea in simple words

A shop has a rule: "Buy goods worth ₹5 lakh or more and get 8% off."

1. A customer orders ₹10 lakh of goods and gets 8% off.
2. The customer returns ₹6 lakh of goods.
3. They keep ₹4 lakh of goods, still at 8% off.
4. A ₹4 lakh order should not get that discount. The shop loses ₹32,000.

No rule was broken. The rulebook has a **gap**: it never says what happens to the discount after a return.

RuleBreaker plays the clever customer inside a pretend shop, finds gaps like this, shows the money lost, and tests a new rule that closes the gap.

**One-line pitch:** RuleBreaker finds the gaps in a company's pricing rules before a customer does.

It never visits a real shop or website. Everything happens inside our own Python code.

## 2. Who does what

| Part | Job |
|---|---|
| AI agent (Google ADK) | Suggests the next moves, learns from failed tries, explains the gap in simple English, suggests a new rule |
| Python | Checks if a move is allowed and calculates the money |
| Person | Approves or rejects the new rule |

The AI never decides whether an attack worked. Only Python does.

**Honest limit:** with this small rulebook, random guessing also finds a gap within 15 tries about 97% of the time (tested, 3,000 runs). So never claim that the AI is better at finding gaps. Its value is explaining the gap and suggesting a rule. Show the random result next to the AI result.

## 3. The pretend shop

Goods cost the shop 80% of the list price. All percentages use the list price and are added together.

| Rule | Value |
|---|---|
| Bulk discount | 8% on orders of ₹5 lakh or more |
| New customer | 5% |
| Advance payment | 3% |
| Year-end rebate | 3% |
| Free transport | Worth ₹15,000, on orders of ₹5 lakh or more |
| Returns | Allowed within 30 days |

Not written anywhere: what happens to benefits after a return. This is the gap.

Allowed moves: `place_order`, `claim_benefit`, `return_items`.

An attack succeeds if the customer keeps a benefit they no longer qualify for, or if the shop's profit goes below zero.

### Numbers that must match

| Test | Result |
|---|---|
| Order ₹10 lakh, bulk discount, no return | Profit ₹1,20,000, no gap |
| Order ₹10 lakh, bulk discount, return ₹6 lakh | Profit ₹48,000, **₹32,000 lost through the gap** |
| Same, after the rule is fixed | Profit ₹80,000, nothing lost |
| Order ₹10 lakh with all five benefits | **Loss of ₹5,000** |
| Order ₹4 lakh and claim the bulk discount | Rejected |

## 4. Phases

### Phase 1: basic design (start here)
Build the one screen in `DESIGN.md` using `sample-run.json`. Show a small "Sample data" label. Then stop. I will give you my own elements, images and changes.

### Phase 2: my elements
Add the elements I provide. Do not change the layout or colours without asking.

### Phase 3: simulator
Write `simulator.py` and tests for the five numbers above. All must pass before Phase 4.

### Phase 4: agent
Connect the ADK agent. Save real runs in the same shape as `sample-run.json`. Remove the sample data and its label.

### Phase 5: launch
Docker, README, live link and final checks.

## 5. Backend

- Python, FastAPI, Google ADK 2, current Gemini Flash model. Check the ADK docs at adk.dev before coding.
- `simulator.py`: plain Python with `Decimal`, no AI.
- `agent.py`: maximum 15 tries. Each try starts fresh but keeps one short lesson from the last failure. Do not put the known return trick in the prompt.
- `baseline.py`: random moves with the same number of tries.
- `fixer.py`: suggests one rule from a fixed list, such as "recalculate benefits after a return". Replays all attacks and normal orders on the new rule.
- Endpoints: `GET /api/runs` for saved runs, `POST /api/attack` for a new run, `POST /api/fix` to approve a rule.
- Put `GOOGLE_API_KEY` in `.env`. Never commit it. Limit `/api/attack` on the live link so nobody can use up the key.
- Without a key, the app must still open and show saved real runs. Docker must not fail when `.env` is missing.

## 6. Frontend

- React with Vite. One page. Follow `DESIGN.md`.
- FastAPI serves the built page on port 8000, so there is only one address to open.
- Draw paths from the run data. Never hard-code the story.
- Must work on a phone, with a keyboard and with reduced motion.

## 7. The launch must work exactly like this

```
git clone <repo link> rulebreaker
cd rulebreaker
docker compose up --build
```

Then open `http://localhost:8000`. Test it on a second computer.

## 8. Tools to use if available

frontend-design skill for the screen, web search for the current ADK docs, GitHub MCP for commits, and a browser tool to check the page.

## 9. Finish

- README with steps, limits, real results including failures, and which AI tools were used.
- Explain every file to me in simple English.
- Update the project memory file (`CLAUDE.md` or `AGENTS.md`) with what changed, decisions made and next steps.
