"""Picks one rule from the fixed list (simulator.FIXES) and proves it by replay.

A fix is accepted only if, in Python:
  1. every attack that found a gap now loses nothing, and
  2. every normal, honest order keeps exactly the same profit as before.
"""
from decimal import Decimal

from simulator import FIXES, Shop, simulate


def normal_orders(shop: Shop) -> list[list[str]]:
    """Honest orders: each benefit alone, at the smallest order that qualifies (or ₹1 lakh), no return."""
    orders = []
    for b in shop.benefits:
        amount = max(int(b.minimum), 100000)
        orders.append([f"place_order {amount}", f"claim_benefit {b.key}"])
    return orders


def replay(attacks: list[list[str]], shop: Shop, fix: str) -> dict:
    """Runs every attack and every normal order on the rulebook as written and with the fix."""

    def row(moves: list[str]) -> dict:
        before, after = simulate(moves, shop=shop), simulate(moves, fix=fix, shop=shop)
        return {
            "moves": moves,
            "lost_before": before["money_lost"],
            "lost_after": after["money_lost"],
            "profit_before": before.get("profit", Decimal("0")),
            "profit_after": after.get("profit", Decimal("0")),
        }

    attack_rows = [row(m) for m in attacks]
    normal_rows = [row(m) for m in normal_orders(shop)]
    blocks_all = all(r["lost_after"] == 0 for r in attack_rows)
    keeps_normal = all(r["profit_after"] == r["profit_before"] for r in normal_rows)
    return {"fix": fix, "attacks": attack_rows, "normal": normal_rows, "passes": blocks_all and keeps_normal}


def choose_fix(gap_moves: list[list[str]], shop: Shop, preferred: str | None = None) -> dict | None:
    """Tries the agent's preferred rule first, then the rest of the list. None if nothing passes."""
    order = ([preferred] if preferred in FIXES else []) + [f for f in FIXES if f != preferred]
    for fix in order:
        result = replay(gap_moves, shop, fix)
        if result["passes"]:
            return {**result, "agent_pick_used": fix == preferred}
    return None
