"""The rulebook as data: what the reader agent fills in from a document, and what the
simulator plays against. Validated here, so nothing the AI writes reaches the maths unchecked."""
from decimal import Decimal

from pydantic import BaseModel, Field

from simulator import DEFAULT_SHOP, Benefit, Shop


class BenefitIn(BaseModel):
    key: str = Field(pattern=r"^[a-z][a-z0-9_]{1,30}$", description="short snake_case id, e.g. bulk")
    name: str = Field(max_length=60, description="plain name with its size, e.g. 'Bulk discount 8%'")
    percent: float = Field(ge=0, le=100, description="discount as a percent of list price, 0 if none")
    flat_value_rupees: int = Field(ge=0, le=10_000_000, description="rupee value the shop pays, e.g. free transport")
    minimum_order_rupees: int = Field(ge=0, le=1_000_000_000, description="order value needed, 0 if none")


class ShopIn(BaseModel):
    name: str = Field(max_length=80)
    cost_percent: float = Field(ge=1, le=99, description="what goods cost the shop, as a percent of list price")
    return_days: int = Field(ge=0, le=365, description="days allowed for returns, 0 if returns are not allowed")
    benefits: list[BenefitIn] = Field(max_length=12, description="only rules that fit these fields; empty if none do")
    unclear: list[str] = Field(
        default_factory=list,
        max_length=6,
        description="rules in the document that could not be written as the fields above, in plain words",
    )


def _dec(value: float) -> Decimal:
    return Decimal(str(round(value, 4)))


def to_shop(data: ShopIn) -> Shop:
    seen: set[str] = set()
    benefits = []
    for b in data.benefits:
        if b.key in seen:
            continue  # ponytail: duplicate keys from the reader are dropped, first one wins
        seen.add(b.key)
        benefits.append(
            Benefit(b.key, b.name, _dec(b.percent) / 100, Decimal(b.flat_value_rupees), Decimal(b.minimum_order_rupees))
        )
    return Shop(data.name, tuple(benefits), _dec(data.cost_percent) / 100, data.return_days)


def from_shop(shop: Shop) -> ShopIn:
    return ShopIn(
        name=shop.name,
        cost_percent=float(shop.cost_share * 100),
        return_days=shop.return_days,
        benefits=[
            BenefitIn(
                key=b.key,
                name=b.name,
                percent=float(b.percent * 100),
                flat_value_rupees=int(b.flat_cost),
                minimum_order_rupees=int(b.minimum),
            )
            for b in shop.benefits
        ],
    )


DEFAULT_SHOP_IN = from_shop(DEFAULT_SHOP)

# The pretend shop's rulebook as a person would write it. Offered in the page as "Use the sample shop".
SAMPLE_RULEBOOK = """Terms of sale
1. Bulk discount: 8% off orders of Rs 5,00,000 or more.
2. New customer: 5% off.
3. Advance payment: 3% off.
4. Year-end rebate: 3% off.
5. Free transport worth Rs 15,000 on orders of Rs 5,00,000 or more.
6. Goods may be returned within 30 days.
All discounts are a share of the list price and are added together.
Goods cost the shop 80% of the list price."""
