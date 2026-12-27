"""Security checks, end to end, with Gemini mocked (no network, no cost). Run: .venv/bin/python -m unittest -v"""
import base64
import json
import logging
import os
import unittest
from unittest import mock

from fastapi.testclient import TestClient
from pydantic import ValidationError

import agent
import server
from server import app
from shop_model import DEFAULT_SHOP_IN, ShopIn

client = TestClient(app)
SECRET = "AIzaSy-THIS-IS-A-TEST-KEY-0000000000"


async def _read(text, pdf):
    return DEFAULT_SHOP_IN


async def _attack(shop_in, max_tries=15):
    yield {"type": "try", "try": {"id": 1, "moves": ["place_order 1000"], "status": "no_gap",
                                  "money_lost": 0, "note": "fine", "idea": "x"}}


def _events(response) -> list[dict]:
    return [json.loads(line) for line in response.text.splitlines() if line.strip()]


class KeyStaysSecret(unittest.TestCase):
    def test_key_never_appears_in_any_response(self):
        with mock.patch.dict(os.environ, {"GOOGLE_API_KEY": SECRET}), mock.patch("server.load_dotenv"):
            bodies = [client.get(p).text for p in ("/api/status", "/api/runs")]
            bodies.append(client.post("/api/attack", json={"text": "x", "model": "nope"}).text)
            bodies.append(client.post("/api/simulate", json={"moves": ["rm -rf /"]}).text)
        for body in bodies:
            self.assertNotIn(SECRET, body)

    def test_google_error_text_is_replaced_by_a_plain_message(self):
        err = RuntimeError(f"401 API key not valid: {SECRET}")
        message = server._friendly(err)
        self.assertNotIn(SECRET, message)
        self.assertIn("API key", message)


class InputLimits(unittest.TestCase):
    def setUp(self):
        self.key = mock.patch("server.has_key", return_value=True)
        self.key.start()
        server._recent.clear()

    def tearDown(self):
        self.key.stop()
        server._recent.clear()

    def test_empty_rulebook_is_refused(self):
        self.assertEqual(client.post("/api/attack", json={"text": "   "}).status_code, 422)

    def test_text_over_20000_characters_is_refused(self):
        self.assertEqual(client.post("/api/attack", json={"text": "a" * 20_001}).status_code, 422)

    def test_only_real_pdfs_under_2mb_are_accepted(self):
        fake = base64.b64encode(b"<html><script>alert(1)</script>").decode()
        self.assertEqual(client.post("/api/attack", json={"pdf_base64": fake}).status_code, 422)
        self.assertEqual(client.post("/api/attack", json={"pdf_base64": "not base64!!"}).status_code, 422)
        big = base64.b64encode(b"%PDF" + b"0" * (2 * 1024 * 1024)).decode()
        self.assertEqual(client.post("/api/attack", json={"pdf_base64": big}).status_code, 422)

    def test_refused_requests_do_not_use_up_the_hourly_limit(self):
        for _ in range(10):
            client.post("/api/attack", json={"text": ""})
        self.assertEqual(sum(len(v) for v in server._recent.values()), 0)

    def test_sixth_attack_in_an_hour_gets_429(self):
        with mock.patch("agent.read_rulebook", _read), mock.patch("agent.attack", _attack), \
             mock.patch("agent.explain", side_effect=AssertionError("no gap, so no explain")), \
             mock.patch.object(server, "SAVE_RUNS", False):
            codes = [client.post("/api/attack", json={"text": "rules"}).status_code for _ in range(server.ATTACKS_PER_HOUR + 1)]
        self.assertEqual(codes[:-1], [200] * server.ATTACKS_PER_HOUR)
        self.assertEqual(codes[-1], 429)

    def test_unknown_model_is_refused_before_gemini_is_called(self):
        with mock.patch("agent.read_rulebook", side_effect=AssertionError("must not be called")):
            self.assertEqual(client.post("/api/attack", json={"text": "r", "model": "gemini-evil"}).status_code, 422)


class WhatGeminiSaysIsChecked(unittest.TestCase):
    def _shop(self, **change):
        data = DEFAULT_SHOP_IN.model_dump()
        data.update(change)
        return data

    def test_reader_cannot_invent_impossible_rules(self):
        bad = [
            {"cost_percent": 0},  # goods that cost nothing
            {"return_days": 9999},
            {"benefits": [{"key": "x; DROP TABLE", "name": "a", "percent": 5, "flat_value_rupees": 0, "minimum_order_rupees": 0}]},
            {"benefits": [{"key": "huge", "name": "a", "percent": 150, "flat_value_rupees": 0, "minimum_order_rupees": 0}]},
        ]
        for change in bad:
            with self.subTest(change=change), self.assertRaises(ValidationError):
                ShopIn(**self._shop(**change))

    def test_rulebook_with_nothing_testable_gets_a_plain_message(self):
        async def nothing(*_):
            return ShopIn(**self._shop(benefits=[], unclear=["Happy hour 6-8 pm: 10% off"]))

        server._recent.clear()
        with mock.patch("server.has_key", return_value=True), mock.patch("agent._ask", nothing), \
             mock.patch.object(server, "SAVE_RUNS", False):
            events = _events(client.post("/api/attack", json={"text": "Happy hour"}))
        server._recent.clear()
        self.assertEqual(events[-1]["type"], "error")
        self.assertIn("None of these rules can be tested", events[-1]["message"])

    def test_attacker_moves_outside_the_allowed_shape_are_rejected(self):
        for move in ("place_order -5", "claim_benefit ../../etc", "__import__('os')", "place_order 1e9"):
            with self.subTest(move=move), self.assertRaises(ValidationError):
                agent.Plan(idea="x", moves=[move])

    def test_raw_gemini_answer_never_reaches_the_logs(self):
        leaked = '{"idea": "SECRET-PROMPT-TEXT", "moves": ["sudo"]}'

        class FakeRunner:
            def __init__(self, **_):
                self.session_service = mock.AsyncMock()
                self.session_service.create_session.return_value = mock.Mock(id="s")

            async def run_async(self, **_):
                part = mock.Mock(text=leaked)
                yield mock.Mock(is_final_response=lambda: True, content=mock.Mock(parts=[part]))

        with mock.patch("agent.InMemoryRunner", FakeRunner), self.assertLogs(level=logging.DEBUG) as logs:
            logging.getLogger("rulebreaker.agent").debug("start")
            with self.assertRaises(agent.BadAnswer) as caught:
                import asyncio
                asyncio.run(agent._ask_once(agent.attacker, [], agent.Plan))
        self.assertNotIn("SECRET-PROMPT-TEXT", str(caught.exception))
        self.assertIsNone(caught.exception.__cause__)
        self.assertFalse(any("SECRET-PROMPT-TEXT" in line for line in logs.output))


class VisitorRunsStayPrivate(unittest.TestCase):
    def test_attack_result_is_not_saved_unless_the_owner_asks(self):
        server._recent.clear()
        with mock.patch("server.has_key", return_value=True), mock.patch("agent.read_rulebook", _read), \
             mock.patch("agent.attack", _attack), mock.patch.object(server, "SAVE_RUNS", False), \
             mock.patch("pathlib.Path.write_text", side_effect=AssertionError("must not save")):
            events = _events(client.post("/api/attack", json={"text": "rules"}))
        self.assertEqual(events[-1]["type"], "done")
        server._recent.clear()


if __name__ == "__main__":
    unittest.main()
