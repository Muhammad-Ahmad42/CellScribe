import re
from collections.abc import Mapping
from datetime import UTC, date, datetime, time, timedelta
from typing import Literal

from cellscribe.modules.commercial.schemas import Price

ID_PATTERN = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
PER = {"cell_month", "month", "year"}
TERM_DAYS = 30


def whole(value: object) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


def price_of(limits: Mapping[str, object]) -> Price | None:
    found = limits.get("price")
    if not isinstance(found, dict):
        return None
    amount, currency, per = found.get("amount"), found.get("currency"), found.get("per")
    if not isinstance(amount, int | float) or amount < 0:
        return None
    if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency) or per not in PER:
        return None
    return Price.model_validate({"amount": float(amount), "currency": currency, "per": per})


def kind_of(limits: Mapping[str, object], trial: bool) -> Literal["pilot", "subscription", "invoice"]:
    if trial:
        return "pilot"
    return "invoice" if limits.get("kind") == "invoice" else "subscription"


def at_midnight(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=UTC)


def term_end(start: date, end: date | None) -> datetime:
    return at_midnight(end if end is not None else start + timedelta(days=TERM_DAYS))


def words(identifier: str) -> str:
    return identifier.replace("_", " ").capitalize()


# Reads of a plan's loose limits: whole numbers, the price, the kind, and the term's start and end.
