from cellscribe.modules.ai.checker.check import at_places
from cellscribe.modules.ai.types import Fact, Packet, Segment

_TIGHT = {"%"}


def render_fact(fact: Fact) -> str:
    number = f"{at_places(fact.value, fact.precision):f}"
    if not fact.unit:
        return number
    return number + fact.unit if fact.unit in _TIGHT else f"{number} {fact.unit}"


def render_segments(segments: list[Segment], packet: Packet) -> str:
    parts = []
    for seg in segments:
        if seg.kind == "text":
            parts.append(seg.text or "")
            continue
        fact = packet.fact(seg.fact_key or "")
        if fact is None:
            raise KeyError(seg.fact_key)
        parts.append(render_fact(fact))
    return "".join(parts)


# Writes each figure from its fact at the fact's precision and unit, in Western digits.
