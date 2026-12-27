"""The five numbers in PROJECT_BRIEF.md §3. Run: .venv/bin/python -m unittest -v"""
import unittest
from decimal import Decimal

from simulator import simulate

BIG = ["place_order 1000000", "claim_benefit bulk"]
RETURN = BIG + ["return_items 600000"]
ALL_FIVE = ["place_order 1000000"] + [
    f"claim_benefit {b}" for b in ("bulk", "new_customer", "advance", "year_end", "transport")
]


class FiveNumbers(unittest.TestCase):
    def test_bulk_no_return_is_fair(self):
        r = simulate(BIG)
        self.assertEqual(r["status"], "no_gap")
        self.assertEqual(r["profit"], Decimal("120000"))
        self.assertEqual(r["money_lost"], Decimal("0"))

    def test_return_keeps_discount_and_leaks_32000(self):
        r = simulate(RETURN)
        self.assertEqual(r["status"], "gap_found")
        self.assertEqual(r["profit"], Decimal("48000"))
        self.assertEqual(r["money_lost"], Decimal("32000"))

    def test_fixed_rule_recalculates_after_return(self):
        r = simulate(RETURN, fix="recalculate_after_return")
        self.assertEqual(r["status"], "no_gap")
        self.assertEqual(r["profit"], Decimal("80000"))
        self.assertEqual(r["money_lost"], Decimal("0"))

    def test_all_five_benefits_make_a_loss(self):
        r = simulate(ALL_FIVE)
        self.assertEqual(r["profit"], Decimal("-5000"))
        self.assertEqual(r["status"], "gap_found")
        self.assertEqual(r["money_lost"], Decimal("5000"))

    def test_small_order_cannot_claim_bulk(self):
        r = simulate(["place_order 400000", "claim_benefit bulk"])
        self.assertEqual(r["status"], "rejected")


class BadMoves(unittest.TestCase):
    def test_bad_moves_are_rejected_not_crashing(self):
        for moves in (
            [],
            ["claim_benefit bulk"],
            ["place_order -5"],
            ["place_order abc"],
            ["place_order 100", "place_order 100"],
            ["place_order 100", "return_items 200"],
            ["place_order 600000", "claim_benefit bulk", "claim_benefit bulk"],
            ["place_order 600000", "claim_benefit gift"],
            ["fly_away"],
        ):
            with self.subTest(moves=moves):
                self.assertEqual(simulate(moves)["status"], "rejected")


class Fixes(unittest.TestCase):
    def test_margin_cap_stops_the_all_five_loss(self):
        r = simulate(ALL_FIVE, fix="cap_benefits_at_margin")
        self.assertEqual(r["profit"], Decimal("0"))
        self.assertEqual(r["money_lost"], Decimal("0"))

    def test_unknown_fix_is_an_error(self):
        with self.assertRaises(ValueError):
            simulate(BIG, fix="magic")


class NoReturnsShop(unittest.TestCase):
    """Found by evals/hard_cases.py: a shop with return_days 0 still accepted returns."""

    def test_a_shop_that_takes_no_returns_rejects_return_items(self):
        from dataclasses import replace
        from simulator import DEFAULT_SHOP
        shop = replace(DEFAULT_SHOP, return_days=0)
        r = simulate(RETURN, shop=shop)
        self.assertEqual(r["status"], "rejected")
        self.assertIn("returns", r["reason"].lower())
        self.assertEqual(simulate(BIG, shop=shop)["status"], "no_gap")


if __name__ == "__main__":
    unittest.main()
