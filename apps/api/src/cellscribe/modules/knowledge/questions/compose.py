import logging
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.service import (
    RESPONSE_JSON_SCHEMA,
    BudgetHeldError,
    BudgetStoppedError,
    CallRequest,
    OutputRefusedError,
    Packet,
    accept_output,
    check_text,
    metered_call,
    parse_response,
)
from cellscribe.modules.knowledge.documents.retrieval import Passage
from cellscribe.modules.knowledge.questions.prompt import INSTRUCTION, PROMPT_VERSION, build_prompt

logger = logging.getLogger("cellscribe.knowledge")
TRIES = 2
UNUSABLE = ("model_error", "timeout", "network", "script_exhausted")


@dataclass(frozen=True)
class Composed:
    text: str | None
    segments: list[dict[str, str]]
    number_check: dict[str, Any] | None
    held_reason: str | None


@dataclass(frozen=True)
class Run:
    sessions: async_sessionmaker[AsyncSession]
    runtime: ModelRuntime
    workspace_id: UUID
    packet_id: UUID


@dataclass(frozen=True)
class Tried:
    output: str | None
    failure: str | None
    check: dict[str, Any] | None


def held(reason: str, check: dict[str, Any] | None = None) -> Composed:
    return Composed(None, [], check, reason)


def segments_of(raw: str, packet: Packet, ids: dict[str, str]) -> list[dict[str, str]]:
    found: list[dict[str, str]] = []
    for seg in parse_response(raw, packet):
        if seg.kind == "text" and seg.text:
            found.append({"text": seg.text})
        elif seg.fact_key in ids:
            found.append({"fact_id": ids[seg.fact_key]})
    return found


def check_of(matched: int, total: int, mismatches: list[dict[str, str | None]]) -> dict[str, Any]:
    return {"matched": matched, "total": total, "mismatches": mismatches}


async def one_try(run: Run, request: CallRequest, packet: Packet) -> Tried:
    result = await metered_call(run.sessions, run.runtime, run.workspace_id, request)
    if result.outcome != "ok" or result.output is None:
        return Tried(None, result.error_code or "model_error", None)
    try:
        text = accept_output(result.output, packet)
    except OutputRefusedError as refused:
        return Tried(None, refused.code, None)
    checked = check_text(text, packet)
    if checked.ok:
        return Tried(result.output, None, check_of(checked.matched, checked.total, []))
    bad: list[dict[str, str | None]] = [
        {"figure": m.figure, "source_value": None if m.source_value is None else str(m.source_value)}
        for m in checked.mismatches
    ]
    return Tried(None, "figure_mismatch", check_of(checked.matched, checked.total, bad))


def request_of(run: Run, packet: Packet, prompt: str, attempt: int) -> CallRequest:
    return CallRequest(
        "answer",
        True,
        packet.hash or "",
        PROMPT_VERSION,
        INSTRUCTION,
        prompt,
        RESPONSE_JSON_SCHEMA,
        run.packet_id,
        None,
        attempt,
    )


async def compose(
    run: Run | None, question: str, packet: Packet, ids: dict[str, str], passages: list[Passage]
) -> Composed:
    if run is None:
        return held("model_unavailable")
    failure: str | None = None
    last: dict[str, Any] | None = None
    unusable = 0
    for attempt in range(1, TRIES + 1):
        prompt = build_prompt(question, packet, passages, failure)
        try:
            tried = await one_try(run, request_of(run, packet, prompt, attempt), packet)
        except (BudgetHeldError, BudgetStoppedError):
            return held("model_unavailable")
        if tried.output is not None and tried.check is not None:
            text = accept_output(tried.output, packet)
            return Composed(text, segments_of(tried.output, packet, ids), tried.check, None)
        failure, last = tried.failure, tried.check or last
        unusable += tried.failure in UNUSABLE
    logger.warning("an answer fell back to its facts after %s tries", TRIES)
    return held("model_unavailable" if unusable == TRIES else "number_check", last)


# Writing one answer: the model's two tries, each checked in code, then its facts alone when both fail.
