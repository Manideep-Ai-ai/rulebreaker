"""FastAPI app. Run: .venv/bin/uvicorn server:app --port 8000

GET  /api/status    is a key set, which model, the sample rulebook
GET  /api/runs      saved real runs, newest first
POST /api/simulate  one bill from Python (no AI)
POST /api/attack    read a rulebook, attack it, stream each try as one JSON line
"""
import base64
import binascii
import json
import logging
import os
import random
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, StringConstraints, field_validator

load_dotenv()  # before agent.py reads GEMINI_MODEL; a missing .env is fine

import agent  # noqa: E402
from baseline import run_baseline  # noqa: E402
from fixer import choose_fix  # noqa: E402
from shop_model import DEFAULT_SHOP_IN, SAMPLE_RULEBOOK, ShopIn, to_shop  # noqa: E402
from simulator import FIXES, simulate  # noqa: E402

log = logging.getLogger("rulebreaker")
ROOT = Path(__file__).parent
DIST = ROOT / "frontend" / "dist"
RUNS = ROOT / "runs"
MAX_TEXT = 20_000
MAX_PDF_BYTES = 2 * 1024 * 1024
ATTACKS_PER_HOUR = int(os.getenv("ATTACKS_PER_HOUR", "5"))
# Off by default: a visitor's rulebook stays in their own browser and is never listed to others.
# Set SAVE_RUNS=1 on your own computer to keep your runs in runs/ (that folder is what the page lists).
SAVE_RUNS = os.getenv("SAVE_RUNS", "").strip() == "1"

app = FastAPI(title="RuleBreaker")
_recent: dict[str, deque] = defaultdict(deque)

Move = Annotated[str, StringConstraints(max_length=40)]


def has_key() -> bool:
    load_dotenv(override=True)  # re-read .env, so a key pasted in later works without a restart
    return bool(os.getenv("GOOGLE_API_KEY", "").strip())


def _plain(value):
    """Decimals become whole rupees for JSON; the maths itself stays in Decimal."""
    if isinstance(value, Decimal):
        return int(value)
    if isinstance(value, dict):
        return {k: _plain(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_plain(v) for v in value]
    return value


class SimulateRequest(BaseModel):
    moves: list[Move] = Field(min_length=1, max_length=20)
    fix: str | None = None
    shop: ShopIn | None = None


class AttackRequest(BaseModel):
    text: str = Field(default="", max_length=MAX_TEXT)
    pdf_base64: str | None = Field(default=None, max_length=MAX_PDF_BYTES * 4 // 3 + 8)
    model: str | None = None  # one of agent.MODELS; checked in the route
    max_tries: int = agent.MAX_TRIES  # one of agent.EFFORT_TRIES

    @field_validator("model")
    @classmethod
    def _known_model(cls, v: str | None) -> str | None:
        if v is not None and v not in agent.MODELS:
            raise ValueError(f"model must be one of {agent.MODELS}")
        return v

    @field_validator("max_tries")
    @classmethod
    def _known_effort(cls, v: int) -> int:
        if v not in agent.EFFORT_TRIES.values():
            raise ValueError(f"max_tries must be one of {sorted(agent.EFFORT_TRIES.values())}")
        return v


@app.get("/api/status")
def status() -> dict:
    return {"has_key": has_key(), "model": agent.MODEL, "models": agent.MODELS, "efforts": agent.EFFORT_TRIES, "max_tries": agent.MAX_TRIES,
            "sample_rulebook": SAMPLE_RULEBOOK, "default_shop": DEFAULT_SHOP_IN.model_dump(), "fixes": FIXES, "attacks_per_hour": ATTACKS_PER_HOUR}


@app.get("/api/runs")
def runs() -> list[dict]:
    saved = [json.loads(p.read_text()) for p in RUNS.glob("*.json")]
    return sorted(saved, key=lambda r: r.get("created", ""), reverse=True)[:20]


@app.post("/api/simulate")
def simulate_bill(body: SimulateRequest) -> dict:
    if body.fix is not None and body.fix not in FIXES:
        raise HTTPException(422, f"Unknown fix. Choose one of: {', '.join(FIXES)}")
    shop = to_shop(body.shop or DEFAULT_SHOP_IN)
    return _plain(simulate(body.moves, fix=body.fix, shop=shop))


def _limit(request: Request) -> None:
    """ponytail: in-memory, per process; a shared store is needed if this ever runs on several machines."""
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    seen = _recent[ip]
    while seen and now - seen[0] > 3600:
        seen.popleft()
    if len(seen) >= ATTACKS_PER_HOUR:
        raise HTTPException(429, f"Limit reached: {ATTACKS_PER_HOUR} attacks an hour. Saved runs still open.")
    seen.append(now)


def _pdf(body: AttackRequest) -> bytes | None:
    if not body.pdf_base64:
        return None
    try:
        data = base64.b64decode(body.pdf_base64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(422, "The attached file could not be read.")
    if len(data) > MAX_PDF_BYTES or not data.startswith(b"%PDF"):
        raise HTTPException(422, "Attach a PDF under 2 MB, or paste the rules as text.")
    return data


def _line(event: dict) -> str:
    return json.dumps(_plain(event)) + "\n"


async def _attack_stream(body: AttackRequest, pdf: bytes | None):
    run_id = agent.new_run_id()
    agent.ANSWERED_BY.set([])
    agent.CHOSEN_MODEL.set(body.model)
    try:
        yield _line({"type": "reading"})
        shop_in = await agent.read_rulebook(body.text.strip(), pdf)
        shop = to_shop(shop_in)
        yield _line({"type": "rules", "shop": shop_in.model_dump()})

        tries = []
        async for event in agent.attack(shop_in, body.max_tries):
            tries.append(event["try"])
            yield _line(event)

        winner = next((t for t in tries if t["status"] == "gap_found"), None)
        seed = random.SystemRandom().randint(1, 10**6)
        run = {
            "id": run_id, "sample": False, "created": datetime.now(timezone.utc).isoformat(),
            "model": ", ".join(agent.ANSWERED_BY.get([])) or agent.MODEL, "shop": shop_in.model_dump(), "tries": tries,
            "baseline": run_baseline(shop, body.max_tries, seed), "max_tries": body.max_tries, "approved": False,
            "missing_rule": None, "explanation": None, "suggested_rule": None, "fix": None, "after_fix": None,
        }
        if winner:
            bill = simulate(winner["moves"], shop=shop)
            try:
                why = await agent.explain(shop_in, winner["moves"], bill)
                run.update(missing_rule=why.missing_rule, explanation=why.explanation)
                preferred = why.preferred_fix
            except Exception:  # the explanation is a nice-to-have; the result stands without it
                log.exception("explainer failed for run %s", run_id)
                run.update(missing_rule="A rule the shop never wrote down", explanation=bill["reason"] + ".")
                preferred = None
            fix = choose_fix([winner["moves"]], shop, preferred)
            if fix:
                run.update(
                    fix=fix["fix"], suggested_rule=FIXES[fix["fix"]], replay=fix,
                    after_fix={"replayed_try": winner["id"], "status": "blocked", "money_lost": 0},
                )
        if SAVE_RUNS:
            try:
                RUNS.mkdir(exist_ok=True)
                (RUNS / f"{run_id}.json").write_text(json.dumps(_plain(run), indent=2))
            except OSError:
                log.exception("could not save run %s; it is still shown on the page", run_id)
        yield _line({"type": "done", "run": run})
    except Exception as err:
        log.exception("attack %s failed", run_id)
        yield _line({"type": "error", "message": _friendly(err)})


def _friendly(err: Exception) -> str:
    if isinstance(err, agent.NothingToTest):
        return "None of these rules can be tested yet. Add a percent off, a rupee value or a minimum order."
    if isinstance(err, agent.BadAnswer):
        return "Gemini's answer did not fit the rulebook format. Try again, or simplify the rules."
    if isinstance(err, TimeoutError):
        return "Gemini did not answer in time. Wait a minute and press send again."
    text = str(err).lower()
    code = getattr(err, "code", None)  # Google's own status; digits in the text can be a retry time
    if "api key" in text or "api_key" in text or "permission" in text or code in (401, 403):
        return "Google rejected the API key. Check GOOGLE_API_KEY in .env and restart the server."
    if code == 503 or "unavailable" in text or "high demand" in text:
        return "Gemini is busy right now (Google says: high demand). Wait a minute and press send again."
    if code == 429 or "quota" in text or "resource_exhausted" in text:
        return "Gemini's quota is used up for now. Wait a minute and try again."
    if "not found" in text and "model" in text:
        return "Gemini does not know that model. Pick another one, or check the model names in .env."
    return "The attack stopped before it finished. Try again."


@app.post("/api/attack")
async def attack_route(body: AttackRequest, request: Request):
    if not has_key():
        raise HTTPException(503, "No API key on this server, so new attacks are off. Saved runs still open.")
    if not body.text.strip() and not body.pdf_base64:
        raise HTTPException(422, "Paste your rules or attach a PDF first.")
    pdf = _pdf(body)
    _limit(request)
    return StreamingResponse(_attack_stream(body, pdf), media_type="application/x-ndjson")


# Serves the built page on the same address (port 8000). Mounted last so /api wins.
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="page")
