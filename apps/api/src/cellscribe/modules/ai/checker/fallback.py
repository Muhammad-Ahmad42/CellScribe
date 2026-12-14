from pydantic import BaseModel

from cellscribe.modules.ai.checker.render import render_fact
from cellscribe.modules.ai.types import Packet

SENTENCE = "This note uses the fixed template: the figures below come straight from the data."


class FallbackRow(BaseModel):
    key: str
    value: str
    scope: str
    period: str


class Fallback(BaseModel):
    sentence: str
    rows: tuple[FallbackRow, ...]
    text: str


def build_fallback(packet: Packet) -> Fallback:
    rows = tuple(
        FallbackRow(key=f.key, value=render_fact(f), scope=f.scope, period=f.period) for f in packet.facts
    )
    lines = [SENTENCE, "", "key | value | scope | period"]
    lines += [f"{r.key} | {r.value} | {r.scope} | {r.period}" for r in rows]
    return Fallback(sentence=SENTENCE, rows=rows, text="\n".join(lines))


# Builds the fixed sentence and the facts table used when the model fails.
