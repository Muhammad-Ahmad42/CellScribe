import re
from decimal import ROUND_HALF_UP, Decimal

from cellscribe.modules.ai.checker.numbers import Figure, canonical_unit, extract
from cellscribe.modules.ai.types import CheckResult, Fact, Mismatch, Packet


def at_places(value: Decimal, places: int) -> Decimal:
    return value.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def _unit_of(fact: Fact) -> str:
    return canonical_unit(fact.unit)


def _agrees(fig: Figure, fact: Fact) -> bool:
    return fig.places >= fact.precision and at_places(fact.value, fig.places) == fig.value


def agreeing_fact(fig: Figure, packet: Packet) -> Fact | None:
    unit = canonical_unit(fig.unit)
    return next((f for f in packet.facts if _unit_of(f) == unit and _agrees(fig, f)), None)


def _judge(fig: Figure, packet: Packet) -> Mismatch | None:
    unit = canonical_unit(fig.unit)
    same_unit = [f for f in packet.facts if _unit_of(f) == unit]
    if any(_agrees(fig, f) for f in same_unit):
        return None
    for fact in same_unit:
        if fig.places < fact.precision and at_places(fact.value, fig.places) == fig.value:
            return Mismatch(
                figure=fig.written, reason="precision", fact_key=fact.key, source_value=fact.value
            )
    for fact in packet.facts:
        if _unit_of(fact) != unit and _agrees(fig, fact):
            return Mismatch(figure=fig.written, reason="unit", fact_key=fact.key, source_value=fact.value)
    return Mismatch(figure=fig.written, reason="no_fact")


def _drop(text: str, spans: list[tuple[int, int]]) -> str:
    for start, end in sorted(spans, reverse=True):
        text = text[:start] + text[end:]
    return re.sub(r"[ \t]{2,}", " ", text).strip()


def check_text(text: str, packet: Packet, *, hold: bool = False) -> CheckResult:
    figures = extract(text, packet)
    bad = [(fig, m) for fig in figures if (m := _judge(fig, packet)) is not None]
    mismatches = tuple(m for _, m in bad)
    if not hold:
        return CheckResult(
            matched=len(figures) - len(bad), total=len(figures), mismatches=mismatches, clean_text=text
        )
    clean = _drop(text, [(f.start, f.end) for f, _ in bad])
    return CheckResult(
        matched=len(figures) - len(bad),
        total=len(figures),
        held=tuple(f.written for f, _ in bad),
        mismatches=mismatches,
        clean_text=clean,
    )


# Checks every figure of a text against a packet; a person's edit can hold unmatched figures out of the text.
