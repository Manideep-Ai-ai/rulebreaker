# RuleBreaker: run guide

About 10 minutes to set up and 2 minutes to look. Everything runs on your own computer. Nothing touches a real shop.

## What it does, in one line

An AI plays a clever customer who never breaks a pricing rule, finds an order the rulebook forgot about, shows the money the shop loses, and proves a one-line fix closes the gap. Python, not the AI, works out every rupee.

## 1. Before you start

- **Docker Desktop**, installed and running: https://docs.docker.com/get-docker/
- **Git**, to download the code: https://git-scm.com/downloads. The repo is public, so you need no account.
- **A Gemini API key** (free), only needed to run a new attack: https://aistudio.google.com/apikey

## 2. Get the code and add your key

```
git clone https://github.com/Manideep-Ai-ai/rulebreaker.git
cd rulebreaker
cp .env.example .env
```

(In the Windows Command Prompt, use `copy .env.example .env` for the last line.)

Open `.env` in any text editor and paste your key after `GOOGLE_API_KEY=`, with no spaces or quotes. Save it. Leave the other lines as they are: they pick the Gemini models that answered fastest in our tests.

`.env` stays on your computer. Git ignores it, and it is not copied into the Docker image.

You can skip the key. The page still opens with a real saved run; only new attacks are switched off.

## 3. Start it

```
docker compose up --build
```

The first build takes a few minutes. When the log shows `Uvicorn running on http://0.0.0.0:8000`, open **http://localhost:8000**.

To stop it, press Ctrl + C in that window, or run `docker compose down`.

## 4. What to look at (2 minutes)

1. **Finding** (opens first): on the left, the money lost in red, the missing rule, and how fast the AI found it compared with random guessing. On the right, how to use the app in three steps. Scrolling turns the glass cube.
2. Press **See the evidence**. This opens **The run**:
   - Left: the shop's rulebook, with the **Missing rule**.
   - Middle: the printer. Its screen shows the money lost; the bill below it proves the number line by line.
   - Right: every path the AI tried. The red one found the gap.
3. Press **Approve the fix**. The new rule joins the rulebook, the red path stops at a wall, and the money lost counts down to ₹0.
4. Press **Replay with new rule**. Python replays every try on the fixed rulebook, with no new AI calls.
5. Optional: change the order, return or benefits on the printer and press **Print again** to work out any bill yourself. You can also pull the paper down, or flick it, to tear it off. On a touch screen, pull the small grip at its bottom edge.
6. Optional: **How it works** shows the five steps from rulebook to proven fix.

## 5. Run a new attack (needs the key)

1. Open **Test your rules**.
2. Press **Use the sample shop**, paste your own pricing rules, or attach a .txt, .md or .pdf file (PDF up to 2 MB) with **+**.
3. Keep the model as it is, or pick another. Then pick an effort: Low (5 tries), Medium (10) or Max (15, the default). Random guessing gets the same number of tries.
4. Press Enter or the arrow. The page moves to **The run** and shows each try as it happens.

A run usually takes under 30 seconds, or up to 2 minutes when Google is busy. If it fails, the page says why, brings back the saved run and keeps your text.

The AI can take a different path each time, so the money lost may not be ₹19,000. Python checks every result, whatever the AI says.

Your rulebook text is sent to Google's Gemini to be read, so don't paste anything confidential. The app does not save your run unless you set `SAVE_RUNS=1` in `.env`.

## 6. If something goes wrong

| What you see | What to do |
|---|---|
| "Add GOOGLE_API_KEY to the .env file…" | Check that `.env` has `GOOGLE_API_KEY=` followed by your key, then restart (see below). |
| "Google rejected the API key" | The key is wrong or incomplete. Copy it again from https://aistudio.google.com/apikey, then restart. |
| "Gemini is busy" or "Gemini's quota is used up" | Wait a minute and try again, or pick another model in the box. |
| "Gemini does not know that model" | Pick another model, or put the model lines in `.env` back as they are in `.env.example`. |
| "None of these rules can be tested yet" | Your text has no rule the app understands. Add a percent off, a rupee value or a minimum order. |
| "Limit reached: 5 attacks an hour" | A safety limit. `docker compose restart` resets it. To raise it, add `ATTACKS_PER_HOUR=20` to `.env` and restart. |
| "port is already allocated" | Something else uses port 8000. Stop it, or change `"8000:8000"` to `"8080:8000"` in `docker-compose.yml` and open http://localhost:8080. |
| The glass cube on the Finding page is grey or missing | Your browser has WebGL 2 switched off. Nothing else depends on it. |

**To restart after changing `.env`:** run `docker compose down`, then `docker compose up --build`.

## 7. What it cannot do yet

- It only understands these rule shapes: a percent off, a rupee-value extra, a minimum order, the shop's cost share and return days. Anything else, such as happy hours, loyalty points or buy-2-get-1, is listed as "Not tested".
- With a rulebook this small, random guessing finds a gap almost as often as the AI. The AI adds the plain-English explanation and the proven fix.
- Fixes come from a fixed list of two: recalculate benefits after a return, or cap all benefits at the shop's margin.

More detail is in `README.md`: photos, a 10-second film, how a run works, security, test results and the failures along the way.
