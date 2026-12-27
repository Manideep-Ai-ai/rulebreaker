# RuleBreaker: run guide

About 10 minutes to set up and 2 minutes to look. Everything runs on your own computer. Nothing touches a real shop.

## What it does, in one line

An AI plays a clever customer who never breaks a pricing rule, finds an order the rulebook forgot about, shows the money the shop loses, and proves a one-line fix closes the gap. Python, not the AI, works out every rupee.

## 1. Before you start

- **Docker Desktop**, installed and running: https://docs.docker.com/get-docker/
- **Access to the GitHub repo**: https://github.com/Manideep-Ai-ai/rulebreaker
- **A Gemini API key** (free), only needed to run a new attack: https://aistudio.google.com/apikey

## 2. Get the code and add your key

```
git clone https://github.com/Manideep-Ai-ai/rulebreaker.git
cd rulebreaker
cp .env.example .env
```

Open `.env` in any text editor and paste your key after `GOOGLE_API_KEY=`, with no spaces or quotes. Save it.

`.env` stays on your computer. Git ignores it, and it is not copied into the Docker image.

You can skip the key. The page still opens with the saved run; only new attacks are switched off.

## 3. Start it

```
docker compose up --build
```

The first build takes a few minutes. When the log shows `Uvicorn running on http://0.0.0.0:8000`, open **http://localhost:8000**.

To stop it, press Ctrl + C in that window, or run `docker compose down`.

## 4. What to look at (2 minutes)

1. **Finding** (opens first): the money lost in red, the rule the rulebook was missing, and how fast the AI found it compared with random guessing.
2. Press **See the evidence**. This opens **The run**:
   - Left: the shop's rulebook, with the **Missing rule**.
   - Middle: the printer. Its screen shows the money lost; the bill below it proves the number line by line.
   - Right: every path the AI tried. The red one found the gap.
3. Press **Approve the fix**. The new rule joins the rulebook, the red path stops at a wall, and the money lost counts down to ₹0.
4. Press **Replay with new rule**. Python replays every try on the fixed rulebook, with no new AI calls.
5. Optional: change the order, return or benefits on the printer and press **Print bill** to work out any bill yourself.

## 5. Run a new attack (needs the key)

1. Open **Test your rules**.
2. Click the box and press **Use the sample shop**, or paste your own pricing rules, or attach a .txt, .md or .pdf file.
3. Pick an effort: Low (5 tries), Medium (10) or Max (15, the default). Random guessing gets the same number of tries.
4. Press Enter or the arrow. The page moves to **The run** and shows each try as it happens.

A run usually takes 30 seconds to 2 minutes. If Google is busy, the page says so and brings back the saved run. Wait a minute and send again.

## 6. If something goes wrong

| What you see | What to do |
|---|---|
| "New attacks are off: there is no API key" | Check that `.env` has `GOOGLE_API_KEY=` followed by your key, then run `docker compose down` and `docker compose up --build`. |
| "Gemini is busy" or "503" | Google's servers are overloaded. Wait a minute and try again. To use a less busy model, add these two lines to `.env` and restart: `GEMINI_MODEL=gemini-3.5-flash` and `GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite`. Then run `docker compose down` and `docker compose up --build`. |
| "Gemini does not know the model" | The model name in `.env` is wrong or retired. Use one of the two names above. |
| "Limit reached: 5 attacks an hour" | A safety limit. `docker compose restart` resets it. To raise it, add `ATTACKS_PER_HOUR=20` to `.env`, then run `docker compose down` and `docker compose up --build`. |
| "port is already allocated" | Something else uses port 8000. Stop it, or change `"8000:8000"` to `"8080:8000"` in `docker-compose.yml` and open http://localhost:8080. |
| The glass cube on the Finding page is grey or missing | Your browser has WebGL 2 switched off. Nothing else depends on it. |

## 7. What it cannot do yet

- It only understands these rule shapes: a percent off, a rupee-value extra, a minimum order, the shop's cost share and return days. Anything else is listed as "Not tested".
- With a rulebook this small, random guessing finds a gap almost as often as the AI. The AI adds the plain-English explanation and the proven fix.
- Fixes come from a fixed list of two: recalculate benefits after a return, or cap all benefits at the shop's margin.

More detail, including the real run's results and the failures along the way, is in `README.md`.
