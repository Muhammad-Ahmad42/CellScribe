import json
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

INSERT = text(
    "INSERT INTO ai.question (id, workspace_id, asked_by, text, state, sources) "
    "VALUES (:id, core.current_workspace(), core.current_user_id(), :text, 'answered', :doc)"
).bindparams(bindparam("doc", type_=JSONB()))
BY_ID = text(
    "SELECT id, asked_by, text, answer, state, sources, created_at FROM ai.question "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
SAVE = text(
    "UPDATE ai.question SET answer = :answer, state = :state, sources = :doc "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
).bindparams(bindparam("doc", type_=JSONB()))
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


@dataclass(frozen=True)
class QuestionRow:
    id: UUID
    asked_by: UUID
    text: str
    answer: str | None
    state: str
    doc: dict[str, Any]
    created_at: datetime


async def insert_question(
    session: AsyncSession, question_id: UUID, body: str, doc: Mapping[str, Any]
) -> None:
    await session.execute(INSERT, {"id": question_id, "text": body, "doc": dict(doc)})


async def question_by_id(session: AsyncSession, question_id: UUID) -> QuestionRow | None:
    row = (await session.execute(BY_ID, {"id": question_id})).first()
    if row is None:
        return None
    found = row.sources if isinstance(row.sources, dict) else {}
    return QuestionRow(row.id, row.asked_by, row.text, row.answer, row.state, found, row.created_at)


async def save_answer(
    session: AsyncSession, question_id: UUID, answer: str | None, state: str, doc: Mapping[str, Any]
) -> None:
    await session.execute(SAVE, {"id": question_id, "answer": answer, "state": state, "doc": dict(doc)})


async def audit(session: AsyncSession, action: str, question_id: UUID, detail: Mapping[str, object]) -> None:
    body = json.loads(json.dumps(detail, default=str))
    await session.execute(AUDIT, {"action": action, "target": f"ai.question:{question_id}", "detail": body})


# The questions' SQL: the question row with its answer document in `sources`, and its audit events.
