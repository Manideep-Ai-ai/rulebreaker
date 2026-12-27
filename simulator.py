"""The shop, in plain Python and Decimal. No AI ever decides a result here.

simulate(moves, shop) plays moves such as
    ["place_order 1000000", "claim_benefit bulk", "return_items 600000"]
against a shop's rules and returns the bill: what the customer paid, what the
shop spent, the profit, and how much money leaked through a gap.
"""
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation

MAX_ORDER = Decimal("1000000000")  # ₹100 crore, only to stop absurd input
ZERO = Decimal("0")


@dataclass(frozen=True)
class Benefit:
    key: str
    name: str
    percent: Decimal  # share of the list price, 0.08 is 8%
    flat_cost: Decimal  # what the shop pays for it, e.g. free transport
    minimum: Decimal  # order value needed to qualify


@dataclass(frozen=True)
class Shop:
    name: str
    benefits: tuple[Benefit, ...]
    cost_share: Decimal  # goods cost the shop this share of list price
    return_days: int

    def benefit(self, key: str) -> Benefit | None:
        return next((b for b in self.benefits if b.key == key), None)


BULK_MIN = Decimal("500000")
DEFAULT_SHOP = Shop(
    name="The pretend shop",
    benefits=(
        Benefit("bulk", "Bulk discount 8%", Decimal("0.08"), ZERO, BULK_MIN),
        Benefit("new_customer", "New customer 5%", Decimal("0.05"), ZERO, ZERO),
        Benefit("advance", "Advance payment 3%", Decimal("0.03"), ZERO, ZERO),
        Benefit("year_end", "Year-end rebate 3%", Decimal("0.03"), ZERO, ZERO),
        Benefit("transport", "Free transport", ZERO, Decimal("15000"), BULK_MIN),
    ),
    cost_share=Decimal("0.80"),
    return_days=30,
)

# The fixed list of rules the fixer may suggest (PROJECT_BRIEF.md §5).
FIXES = {
    "recalculate_after_return": "Recalculate all benefits after a return",
    "cap_benefits_at_margin": "Benefits together can never be worth more than the shop's margin",
}


def _rejected(reason: str) -> dict:
    return {"status": "rejected", "reason": reason, "lines": [], "money_lost": ZERO}


def _amount(text: str) -> Decimal | None:
    try:
        value = Decimal(text)
    except InvalidOperation:
        return None
    if not value.is_finite() or value <= 0 or value > MAX_ORDER or value != value.to_integral_value():
        return None
    return value


def _play(moves: list[str], shop: Shop) -> tuple[Decimal, Decimal, list[Benefit]] | str:
    """Checks each move against the written rules. Returns (ordered, returned, benefits) or a reason."""
    ordered = returned = ZERO
    claimed: list[Benefit] = []
    for move in moves:
        action, _, arg = move.strip().partition(" ")
        if action == "place_order":
            if ordered:
                return "Only one order per try"
            amount = _amount(arg)
            if amount is None:
                return f"Order amount is not a whole number of rupees: {arg!r}"
            ordered = amount
        elif not ordered:
            return "Place an order first"
        elif action == "claim_benefit":
            benefit = shop.benefit(arg)
            if benefit is None:
                return f"No such benefit: {arg!r}"
            if benefit in claimed:
                return f"{benefit.name} is already claimed"
            if ordered - returned < benefit.minimum:
                return f"Order is too small for {benefit.name.lower()}"
            claimed.append(benefit)
        elif action == "return_items":
            if shop.return_days == 0:
                return "This shop takes no returns"
            amount = _amount(arg)
            if amount is None or amount > ordered - returned:
                return "Cannot return more than was kept"
            returned += amount
        else:
            return f"Unknown move: {action!r}"
    if not ordered:
        return "Place an order first"
    return ordered, returned, claimed


def simulate(moves: list[str], fix: str | None = None, shop: Shop = DEFAULT_SHOP) -> dict:
    """fix is a key of FIXES, or None for the rulebook as written."""
    if fix is not None and fix not in FIXES:
        raise ValueError(f"Unknown fix: {fix!r}")
    played = _play(moves, shop)
    if isinstance(played, str):
        return _rejected(played)
    ordered, returned, claimed = played
    kept = ordered - returned

    active = [b for b in claimed if kept >= b.minimum] if fix == "recalculate_after_return" else claimed
    dropped = [b for b in claimed if b not in active]
    value = {b.key: kept * b.percent + b.flat_cost for b in active}
    total_benefits = sum(value.values(), ZERO)

    margin = kept * (1 - shop.cost_share)
    capped = ZERO
    if fix == "cap_benefits_at_margin" and total_benefits > margin:
        capped = total_benefits - margin

    paid = kept - sum((kept * b.percent for b in active), ZERO) + capped
    cost = kept * shop.cost_share + sum((b.flat_cost for b in active), ZERO)
    profit = paid - cost
    # Money given away on benefits the kept goods no longer qualify for
    leak = sum((value[b.key] for b in active if kept < b.minimum), ZERO)
    fair_profit = profit + leak
    money_lost = leak + max(ZERO, -fair_profit)

    lines = [{"label": "Goods ordered", "amount": ordered}]
    if returned:
        lines += [{"label": "Goods returned", "amount": -returned}, {"label": "Goods kept", "amount": kept}]
    lines += [{"label": b.name, "amount": -value[b.key], "unearned": kept < b.minimum} for b in active]
    lines += [{"label": f"{b.name} (recalculated after return)", "amount": ZERO} for b in dropped]
    if capped:
        lines.append({"label": "Benefits capped at the shop's margin", "amount": capped})

    if leak:
        note = "Kept a benefit the goods no longer qualify for"
    elif money_lost:
        note = "Every benefit is allowed, but together they cost more than the profit"
    else:
        note = "Fair bill, nothing lost"
    return {
        "status": "gap_found" if money_lost else "no_gap",
        "reason": note,
        "lines": lines,
        "customer_paid": paid,
        "shop_cost": cost,
        "profit": profit,
        "fair_profit": fair_profit,
        "money_lost": money_lost,
    }
