from datetime import UTC, datetime
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import flag_is_on
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.jobs import repository as jobs
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.modules.ai.service import LazyRuntime, spend_meter
from cellscribe.modules.knowledge import problems
from cellscribe.modules.knowledge.answer_schemas import Answer as AnswerBody
from cellscribe.modules.knowledge.answer_schemas import QuestionAccepted, QuestionCreate
from cellscribe.modules.knowledge.questions import repository
from cellscribe.modules.knowledge.questions.repository import QuestionRow
from cellscribe.modules.knowledge.questions.start import start_doc
from cellscribe.modules.knowledge.runtime import resolve
from cellscribe.modules.knowledge.schemas import JobRef

ANSWER_KIND = "answer_question"


def answer_view(row: QuestionRow) -> AnswerBody:
    found = row.doc
    return AnswerBody.model_validate(
        {
            "id": row.id,
            "text": row.text,
            "issue_id": found.get("issue_id"),
            "status": found["status"],
            "asked_at": row.created_at,
            "stale": None,
            "partial": None,
            **{
                key: found[key]
                for key in (
                    "understood",
                    "steps",
                    "segments",
                    "facts",
                    "number_check",
                    "data_used",
                    "not_checked",
                    "confidence",
                    "not_enough_data",
                    "facts_only",
                    "citations",
                    "trace_id",
                )
            },
        }
    )


async def check_budget(context: WorkspaceContext, runtime: LazyRuntime | None) -> None:
    model = resolve(runtime)
    if model is None:
        return
    meter = await spend_meter(context.sessions, model, context.workspace_id)
    if meter.state not in ("over", "stopped"):
        return
    wait = max(0, int((meter.resets_at - datetime.now(UTC)).total_seconds()))
    raise ProblemError(problems.AI_BUDGET_USED, problems.BUDGET_DETAIL, headers={"Retry-After": str(wait)})


async def accept(session: AsyncSession, body: QuestionCreate, *, knowledge: bool) -> Answer:
    question_id = uuid7()
    doc = await start_doc(session, body, knowledge=knowledge)
    await repository.insert_question(session, question_id, body.text.strip(), doc)
    job = await jobs.enqueue(
        session, ANSWER_KIND, {"question_id": str(question_id)}, f"{ANSWER_KIND}:{question_id}"
    )
    detail = {"issue_id": doc["issue_id"], "characters": len(body.text), "job": job}
    await repository.audit(session, "question.asked", question_id, detail)
    row = await repository.question_by_id(session, question_id)
    if row is None:
        raise LookupError("the stored question is missing")
    return Answer(202, QuestionAccepted(answer=answer_view(row), job=JobRef(id=str(job))))


async def ask_question(
    context: WorkspaceContext, runtime: LazyRuntime | None, asked: RequestKey, body: QuestionCreate
) -> JSONResponse:
    await check_budget(context, runtime)
    knowledge = flag_is_on(FlagName.KNOWLEDGE_BASE, context.overrides)

    async def work(session: AsyncSession) -> Answer:
        return await accept(session, body, knowledge=knowledge)

    return await run_once(context, asked, work)


async def get_answer(context: WorkspaceContext, question_id: UUID) -> AnswerBody:
    async with context.transaction() as session:
        row = await repository.question_by_id(session, question_id)
    if row is None or row.asked_by != context.user_id:
        raise ProblemError(NOT_FOUND)
    return answer_view(row)


# Asking and reading a question: the budget check, one idempotent transaction with its job, and the answer.
