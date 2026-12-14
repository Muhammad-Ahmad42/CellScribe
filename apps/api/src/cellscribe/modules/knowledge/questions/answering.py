import logging
import secrets
from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext, JobLockLostError
from cellscribe.modules.ai.calls.embedding import metered_embed
from cellscribe.modules.ai.service import (
    BudgetHeldError,
    BudgetStoppedError,
    Packet,
    issue_packet,
    store_packet,
)
from cellscribe.modules.knowledge.documents.retrieval import Passage, nearest_passages
from cellscribe.modules.knowledge.questions import doc, repository
from cellscribe.modules.knowledge.questions.compose import Composed, Run, compose
from cellscribe.modules.knowledge.questions.fact_view import answer_facts
from cellscribe.modules.knowledge.questions.facts import typed_packet
from cellscribe.modules.knowledge.questions.repository import QuestionRow
from cellscribe.modules.knowledge.questions.understand import Typed
from cellscribe.modules.knowledge.runtime import runtime_of

logger = logging.getLogger("cellscribe.knowledge")


def typed_of(work: dict[str, Any]) -> Typed:
    days = tuple(date.fromisoformat(each) for each in work["days"])
    return Typed(dict(work["cells"]), days, tuple(work["slots"]))


async def build_packet(session: AsyncSession, work: dict[str, Any], issue_id: str | None) -> Packet:
    if issue_id is None:
        return await typed_packet(session, typed_of(work))
    packet = await issue_packet(session, UUID(issue_id))
    return packet.model_copy(update={"identifiers": (*packet.identifiers, *work["cells"])})


def refusal_of(work: dict[str, Any], issue_id: str | None, packet: Packet) -> str | None:
    if issue_id is None and not work["cells"]:
        return doc.NO_CELL
    if issue_id is None and not work["days"]:
        return doc.NO_DAY
    return None if packet.facts else doc.NO_FACTS


async def find_passages(context: JobContext, run: Run | None, question: str) -> list[Passage]:
    if run is None:
        return []
    try:
        result = await metered_embed(context.sessions, run.runtime, run.workspace_id, [question], query=True)
    except (BudgetHeldError, BudgetStoppedError):
        return []
    if result.outcome != "ok" or not result.vectors:
        return []
    async with context.transaction() as session:
        return await nearest_passages(session, result.vectors[0])


async def write_answer(
    context: JobContext, workspace_id: UUID, row: QuestionRow
) -> tuple[dict[str, Any], str | None]:
    work, issue_id = row.doc["work"], row.doc.get("issue_id")
    async with context.transaction() as session:
        packet = await build_packet(session, work, issue_id)
        refused = refusal_of(work, issue_id, packet)
        stored = await store_packet(session, "answer", row.id, packet) if packet.facts else None
        sealed = packet if stored is None else packet.model_copy(update={"hash": stored.hash})
        facts = [] if stored is None else await answer_facts(session, sealed, stored.fact_ids)
    runtime = runtime_of(context.services)
    run = (
        None if runtime is None or stored is None else Run(context.sessions, runtime, workspace_id, stored.id)
    )
    searched = bool(work.get("knowledge")) and run is not None
    passages = await find_passages(context, run, row.text) if searched else []
    composed: Composed | None = None
    if refused is None and stored is not None:
        composed = await compose(run, row.text, sealed, stored.fact_ids, passages)
    done = doc.Finished(sealed, facts, composed, passages, refused, searched)
    final = doc.final_doc(row.doc, done, row.doc["understood_line"])
    return final, None if composed is None else composed.text


async def save(context: JobContext, row: QuestionRow, final: dict[str, Any], text: str | None) -> None:
    state = "refused" if final["status"] in ("not_enough_data", "failed") else "answered"
    async with context.transaction() as session:
        await repository.save_answer(session, row.id, text, state, final)
        detail = {"status": final["status"], "facts": len(final["facts"]), "check": final["number_check"]}
        await repository.audit(session, "question.answered", row.id, detail)


async def failed(context: JobContext, row: QuestionRow) -> None:
    trace = secrets.token_hex(16)
    logger.warning("question %s failed, trace %s", row.id, trace)
    final = {**row.doc, "status": "failed", "trace_id": trace, "steps": []}
    await save(context, row, final, None)


async def answer_question(context: JobContext, question_id: UUID) -> None:
    workspace_id = context.workspace_id
    if workspace_id is None:
        raise LookupError("the answer job runs inside a workspace")
    async with context.transaction() as session:
        row = await repository.question_by_id(session, question_id)
    if row is None or row.doc.get("status") != "running":
        return
    try:
        final, text = await write_answer(context, workspace_id, row)
    except JobLockLostError:
        raise
    except Exception:
        await failed(context, row)
        return
    await save(context, row, final, text)


# The answer job: build the packet, store it, find passages, write and check the answer, save its document.
