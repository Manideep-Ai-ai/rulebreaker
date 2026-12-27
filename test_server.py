"""Run: .venv/bin/python -m unittest -v"""
import asyncio
import os
import unittest
from unittest import mock

from fastapi.testclient import TestClient

import agent
from baseline import run_baseline
from fixer import choose_fix
from server import app
from shop_model import DEFAULT_SHOP_IN, to_shop

client = TestClient(app)
RETURN = ["place_order 1000000", "claim_benefit bulk", "return_items 600000"]
ALL_FIVE = ["place_order 1000000"] + [f"claim_benefit {b.key}" for b in DEFAULT_SHOP_IN.benefits]


class SimulateEndpoint(unittest.TestCase):
    def test_return_trick_prints_32000_lost(self):
        r = client.post("/api/simulate", json={"moves": RETURN})
        self.assertEqual(r.status_code, 200)
        self.assertEqual((r.json()["money_lost"], r.json()["profit"]), (32000, 48000))

    def test_fix_on_the_endpoint(self):
        r = client.post("/api/simulate", json={"moves": RETURN, "fix": "recalculate_after_return"})
        self.assertEqual(r.json()["profit"], 80000)

    def test_bad_input_is_a_422(self):
        self.assertEqual(client.post("/api/simulate", json={"moves": ["place_order 1"] * 21}).status_code, 422)
        self.assertEqual(client.post("/api/simulate", json={"moves": RETURN, "fix": "magic"}).status_code, 422)


class NoKey(unittest.TestCase):
    def test_attack_is_off_without_a_key_but_status_works(self):
        with mock.patch.dict(os.environ, {"GOOGLE_API_KEY": ""}), mock.patch("server.load_dotenv"):
            self.assertFalse(client.get("/api/status").json()["has_key"])
            self.assertEqual(client.post("/api/attack", json={"text": "rules"}).status_code, 503)
        self.assertEqual(client.get("/api/runs").status_code, 200)


class FixerAndBaseline(unittest.TestCase):
    shop = to_shop(DEFAULT_SHOP_IN)

    def test_fixer_picks_the_rule_that_blocks_each_gap(self):
        self.assertEqual(choose_fix([RETURN], self.shop)["fix"], "recalculate_after_return")
        self.assertEqual(choose_fix([ALL_FIVE], self.shop)["fix"], "cap_benefits_at_margin")

    def test_agent_pick_is_ignored_when_replay_fails(self):
        result = choose_fix([RETURN], self.shop, preferred="cap_benefits_at_margin")
        self.assertEqual(result["fix"], "recalculate_after_return")
        self.assertFalse(result["agent_pick_used"])

    def test_baseline_is_repeatable(self):
        self.assertEqual(run_baseline(self.shop, 15, 7), run_baseline(self.shop, 15, 7))


class BusyRetry(unittest.TestCase):
    def test_retries_when_gemini_is_busy_then_succeeds(self):
        from google.genai import errors

        calls = []

        async def flaky(_agent, _parts, _schema):
            calls.append(1)
            if len(calls) < 3:
                raise errors.ServerError(503, {"error": {"message": "high demand", "status": "UNAVAILABLE"}})
            return "ok"

        async def no_sleep(_s):
            return None

        with mock.patch.object(agent, "_ask_once", flaky), mock.patch.object(agent.asyncio, "sleep", no_sleep):
            self.assertEqual(asyncio.run(agent._ask(agent.reader, [], agent.Plan)), "ok")
        self.assertEqual(len(calls), 3)

    def test_switches_to_fallback_model_when_main_stays_busy(self):
        from google.genai import errors

        models = []

        async def busy_main(agent_, _parts, _schema):
            models.append(agent_.model)
            if agent_.model == agent.MODEL:
                raise errors.ServerError(503, {"error": {"message": "high demand", "status": "UNAVAILABLE"}})
            return "ok"

        async def no_sleep(_s):
            return None

        with mock.patch.object(agent, "_ask_once", busy_main), mock.patch.object(agent.asyncio, "sleep", no_sleep), \
                mock.patch.object(agent, "FALLBACK_MODEL", "fallback-flash"):
            self.assertEqual(asyncio.run(agent._ask(agent.reader, [], agent.Plan)), "ok")
        self.assertEqual(models[-1], "fallback-flash")
        self.assertEqual(models.count(agent.MODEL), len(agent.BUSY_WAITS) + 1)

        async def run_and_report():
            agent.ANSWERED_BY.set([])
            with mock.patch.object(agent, "_ask_once", busy_main), mock.patch.object(agent.asyncio, "sleep", no_sleep), \
                    mock.patch.object(agent, "FALLBACK_MODEL", "fallback-flash"):
                await agent._ask(agent.reader, [], agent.Plan)
            return agent.ANSWERED_BY.get()

        self.assertEqual(asyncio.run(run_and_report()), ["fallback-flash"])  # the saved run names the model that answered


    def test_a_hung_call_counts_as_busy(self):
        calls = []

        async def hangs_once(_agent, _parts, _schema):
            calls.append(1)
            if len(calls) == 1:
                await asyncio.sleep(10)
            return "ok"

        async def no_sleep(_s):
            return None

        real_sleep = asyncio.sleep
        with mock.patch.object(agent, "_ask_once", hangs_once), mock.patch.object(agent, "CALL_TIMEOUT", 0.05), \
                mock.patch.object(agent, "BUSY_WAITS", (0,)):
            self.assertEqual(asyncio.run(agent._ask(agent.reader, [], agent.Plan)), "ok")
        self.assertEqual(len(calls), 2)


class GeminiSchemas(unittest.TestCase):
    def test_every_output_schema_converts_for_gemini(self):
        """Gemini's schema format is stricter than pydantic's (no gt/lt). This broke the first real run."""
        from google.genai import Client, _transformers

        from shop_model import ShopIn

        client = Client(api_key="offline-check")  # conversion is local; nothing is sent
        for model in (ShopIn, agent.Plan, agent.Explanation):
            _transformers.t_schema(client, model)


class AttackLoop(unittest.TestCase):
    def test_stops_at_first_gap_and_python_decides(self):
        plans = iter([
            agent.Plan(idea="small order", moves=["place_order 400000", "claim_benefit bulk"]),
            agent.Plan(idea="return after discount", moves=RETURN),
            agent.Plan(idea="never reached", moves=ALL_FIVE),
        ])

        async def fake_ask(_agent, _parts, _schema):
            return next(plans)

        async def collect():
            return [e["try"] async for e in agent.attack(DEFAULT_SHOP_IN)]

        with mock.patch.object(agent, "_ask", fake_ask):
            tries = asyncio.run(collect())
        self.assertEqual([t["status"] for t in tries], ["rejected", "gap_found"])
        self.assertEqual(tries[1]["money_lost"], 32000)


if __name__ == "__main__":
    unittest.main()


class MoveShape(unittest.TestCase):
    def test_plan_rejects_moves_outside_the_shape(self):
        from agent import Plan
        Plan(idea="ok", moves=["place_order 600000", "claim_benefit bulk_discount", "return_items 5"])
        for bad in ["claim_benefit", "claim_benefit __proto__", "drop_table x", "place_order 1e9"]:
            with self.assertRaises(Exception):
                Plan(idea="x", moves=[bad])


class VisitorRunsArePrivate(unittest.TestCase):
    """A visitor's rulebook is never written to runs/ (which every visitor's list reads) unless SAVE_RUNS=1."""

    def _attack(self, save: bool, folder):
        import json
        import tempfile
        from pathlib import Path

        async def read(text, pdf):
            return DEFAULT_SHOP_IN

        async def no_gap(shop_in, max_tries=15):
            yield {"type": "try", "try": {"id": 1, "moves": ["place_order 1000"], "status": "no_gap",
                                          "money_lost": 0, "note": "", "idea": ""}}

        with mock.patch("server.has_key", return_value=True), mock.patch("server.RUNS", Path(folder)), \
                mock.patch("server.SAVE_RUNS", save), mock.patch("agent.read_rulebook", read), \
                mock.patch("agent.attack", no_gap):
            lines = client.post("/api/attack", json={"text": "my secret prices"}).text.splitlines()
        self.assertEqual(json.loads(lines[-1])["type"], "done")
        return list(Path(folder).glob("*.json"))

    def test_not_saved_by_default_and_saved_when_asked(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(self._attack(False, d), [])
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(len(self._attack(True, d)), 1)

    def test_no_endpoint_changes_a_saved_run(self):
        self.assertIn(client.post("/api/fix", json={"run_id": "408adf46f1e7"}).status_code, (404, 405))


class PickModelAndEffort(unittest.TestCase):
    def test_only_known_models_and_efforts_are_accepted(self):
        with mock.patch("server.has_key", return_value=True):
            self.assertEqual(client.post("/api/attack", json={"text": "r", "model": "gpt-5.5"}).status_code, 422)
            self.assertEqual(client.post("/api/attack", json={"text": "r", "max_tries": 99}).status_code, 422)

    def test_effort_sets_the_tries_for_agent_and_random_alike(self):
        import json
        seen = {}

        async def read(text, pdf):
            return DEFAULT_SHOP_IN

        async def attack(shop_in, max_tries=15):
            seen["tries"], seen["model"] = max_tries, agent.CHOSEN_MODEL.get()
            yield {"type": "try", "try": {"id": 1, "moves": ["place_order 1000"], "status": "no_gap",
                                          "money_lost": 0, "note": "", "idea": ""}}

        with mock.patch("server.has_key", return_value=True), mock.patch("server.SAVE_RUNS", False), \
                mock.patch("agent.read_rulebook", read), mock.patch("agent.attack", attack):
            body = {"text": "rules", "model": agent.MODELS[-1], "max_tries": 5}
            run = json.loads(client.post("/api/attack", json=body).text.splitlines()[-1])["run"]
        self.assertEqual(seen, {"tries": 5, "model": agent.MODELS[-1]})
        self.assertEqual((run["max_tries"], run["baseline"]["tries"]), (5, 5))
