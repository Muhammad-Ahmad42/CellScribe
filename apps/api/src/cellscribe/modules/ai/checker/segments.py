from typing import Any

from cellscribe.modules.ai.checker.check import agreeing_fact
from cellscribe.modules.ai.checker.numbers import extract
from cellscribe.modules.ai.types import Packet


def split_segments(text: str, packet: Packet) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    cursor = 0
    for fig in extract(text, packet):
        fact = agreeing_fact(fig, packet)
        if fact is None or fig.start < cursor:
            continue
        if fig.start > cursor:
            found.append({"text": text[cursor : fig.start]})
        written = text[fig.start : fig.end]
        found.append({"figure": {"text": written, "fact_key": fact.key, "check": "match"}})
        cursor = fig.end
    if cursor < len(text):
        found.append({"text": text[cursor:]})
    return found


# Splits a checked text into text and figure segments, each figure naming the fact it agrees with.
