"""Random guessing with the same number of tries as the agent, so the page can show both honestly."""
import random

from simulator import Shop, simulate


def _amounts(shop: Shop) -> list[int]:
    """Order sizes around every threshold in the rulebook, plus a few round numbers."""
    marks = {int(b.minimum) for b in shop.benefits if b.minimum > 0} or {500000}
    amounts = {100000, 1000000}
    for m in marks:
        amounts |= {m // 2, m, m * 2}
    return sorted(a for a in amounts if a > 0)


def random_moves(shop: Shop, rng: random.Random) -> list[str]:
    order = rng.choice(_amounts(shop))
    keys = [b.key for b in shop.benefits]
    claims = rng.sample(keys, rng.randint(1, len(keys)))
    moves = [f"place_order {order}"] + [f"claim_benefit {k}" for k in claims]
    if shop.return_days and rng.random() < 0.5:
        moves.append(f"return_items {rng.choice([order // 4, order // 2, order * 3 // 5])}")
    return moves


def run_baseline(shop: Shop, tries: int, seed: int) -> dict:
    rng = random.Random(seed)
    for n in range(1, tries + 1):
        moves = random_moves(shop, rng)
        if simulate(moves, shop=shop)["status"] == "gap_found":
            return {"found_at": n, "tries": tries, "seed": seed, "moves": moves}
    return {"found_at": None, "tries": tries, "seed": seed, "moves": None}
