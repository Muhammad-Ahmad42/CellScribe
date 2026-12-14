import logging
from dataclasses import dataclass, field
from typing import Any, Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import metered_call
from cellscribe.modules.ai.calls.types import CallRequest
from cellscribe.modules.ai.checker import (
    RESPONSE_JSON_SCHEMA,
    OutputRefusedError,
    accept_output,
    build_fallback,
    check_text,
    parse_response,
    render_fact,
)
from cellscribe.modules.ai.notes.prompt import INSTRUCTION, PROMPT_VERSION, build_prompt
from cellscribe.modules.ai.types import Packet

logger = logging.getLogger("cellscribe.ai")
TRIES = 2


@dataclass(frozen=True)
class Try:
    attempt: int
    matched: int
    total: int
    passed: bool
    mismatches: list[dict[str, Any]] = field(default_factory=list)


@dataclass(frozen=True)
class Drafted:
    kind: Literal["model", "fallback"]
    text: str
    segments: list[dict[str, Any]]
    fallback: dict[str, Any] | None
    tries: list[Try]


def body_segments(raw: str, packet: Packet) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for seg in parse_response(raw, packet):
        if seg.kind == "text":
            found.append({"text": seg.text})
            continue
        fact = packet.fact(seg.fact_key or "")
        if fact is not None:
            found.append({"figure": {"text": render_fact(fact), "fact_key": fact.key, "check": "match"}})
    return found


def template(packet: Packet, tries: list[Try]) -> Drafted:
    plain = build_fallback(packet)
    rows = [row.model_dump() for row in plain.rows]
    last = Try(len(tries) + 1, len(packet.facts), len(packet.facts), True)
    return Drafted("fallback", plain.text, [], {"sentence": plain.sentence, "rows": rows}, [*tries, last])


async def try_once(
    sessions: async_sessionmaker[AsyncSession],
    runtime: ModelRuntime,
    workspace_id: UUID,
    request: CallRequest,
    packet: Packet,
) -> tuple[Drafted | None, Try, str]:
    result = await metered_call(sessions, runtime, workspace_id, request)
    if result.outcome != "ok" or result.output is None:
        return None, Try(request.attempt, 0, 0, False), result.error_code or "model_error"
    try:
        text = accept_output(result.output, packet)
    except OutputRefusedError as refused:
        return None, Try(request.attempt, 0, 0, False), refused.code
    checked = check_text(text, packet)
    mismatches = [
        {"figure": m.figure, "source_value": None if m.source_value is None else str(m.source_value)}
        for m in checked.mismatches
    ]
    made = Try(request.attempt, checked.matched, checked.total, checked.ok, mismatches)
    if not checked.ok:
        return None, made, "figure_mismatch"
    return Drafted("model", text, body_segments(result.output, packet), None, [made]), made, ""


async def draft_note(
    sessions: async_sessionmaker[AsyncSession],
    runtime: ModelRuntime | None,
    workspace_id: UUID,
    packet: Packet,
    packet_id: UUID,
) -> Drafted:
    tries: list[Try] = []
    failure: str | None = None
    if runtime is None:
        return template(packet, tries)
    for attempt in range(1, TRIES + 1):
        request = CallRequest(
            "note",
            True,
            packet.hash or "",
            PROMPT_VERSION,
            INSTRUCTION,
            build_prompt(packet, failure),
            RESPONSE_JSON_SCHEMA,
            packet_id,
            None,
            attempt,
        )
        done, made, failure = await try_once(sessions, runtime, workspace_id, request, packet)
        if done is not None:
            return Drafted("model", done.text, done.segments, None, [*tries, made])
        tries.append(made)
    logger.warning("note fell back to the template after %s tries", TRIES)
    return template(packet, tries)


# Drafting one note: the model's two tries, each checked, then the fixed template when both fail.
