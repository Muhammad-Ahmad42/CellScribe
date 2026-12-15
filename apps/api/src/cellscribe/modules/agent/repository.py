from dataclasses import dataclass, field
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects import postgresql as pg
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.agent.types import RunRow

INSERT_RUN = text(
    "INSERT INTO agent.agent_run (id, workspace_id, message_id, thread_id, attempt, parent_run_id, "
    "autonomy, versions) VALUES (:id, core.current_workspace(), :message, :thread, :attempt, :parent, "
    ":autonomy, :versions) ON CONFLICT (message_id, attempt) DO NOTHING"
).bindparams(bindparam("versions", type_=pg.JSONB()))
SELECT_RUN = text(
    "SELECT id, message_id, thread_id, attempt, state, autonomy, email_type, tool_calls, "
    "finished_at IS NOT NULL AS finished, outcome_code FROM agent.agent_run WHERE id = :id"
)
BY_ATTEMPT = text(
    "SELECT id, message_id, thread_id, attempt, state, autonomy, email_type, tool_calls, "
    "finished_at IS NOT NULL AS finished, outcome_code FROM agent.agent_run "
    "WHERE message_id = :message AND attempt = :attempt"
)
LATEST = text(
    "SELECT id, message_id, thread_id, attempt, state, autonomy, email_type, tool_calls, "
    "finished_at IS NOT NULL AS finished, outcome_code FROM agent.agent_run "
    "WHERE message_id = :message ORDER BY attempt DESC LIMIT 1"
)
MOVE = text(
    "UPDATE agent.agent_run SET state = :state, waiting_on = CAST(:waiting_on AS text), "
    "outcome_code = CAST(:outcome AS text), "
    "waiting_since = CASE WHEN CAST(:waiting_on AS text) IS NULL THEN NULL ELSE now() END, "
    "finished_at = CASE WHEN CAST(:finished AS boolean) THEN now() ELSE finished_at END, "
    "email_type = coalesce(CAST(:email_type AS text), email_type), "
    "classification = coalesce(:classification, classification) "
    "WHERE id = :id AND finished_at IS NULL"
).bindparams(bindparam("classification", type_=pg.JSONB(none_as_null=True)))
SET_ASSIGNEE = text("UPDATE agent.agent_run SET assignee_id = :user WHERE id = :id")
ASSIGNEE = text("SELECT assignee_id FROM agent.agent_run WHERE id = :id")
UNLINK = text("UPDATE agent.agent_run SET parent_run_id = NULL WHERE id = :id")
SET_JOB = text("UPDATE agent.agent_run SET job_id = :job WHERE id = :id")
ADD_CALLS = text("UPDATE agent.agent_run SET tool_calls = greatest(tool_calls, :position) WHERE id = :id")
INSERT_CALL = text(
    "INSERT INTO agent.tool_call (id, workspace_id, run_id, position, tool, access, schema_version, input, "
    "output, input_summary, output_summary, state, finished_at, duration_ms) "
    "VALUES (:id, core.current_workspace(), :run, :position, :tool, 'read', 'v1', :input, :output, :ins, "
    ":outs, 'done', now(), :ms) ON CONFLICT (run_id, position) DO NOTHING"
).bindparams(bindparam("input", type_=pg.JSONB()), bindparam("output", type_=pg.JSONB()))
INSERT_REPLY = text(
    "INSERT INTO agent.reply (id, workspace_id, run_id, message_id, kind, release) "
    "VALUES (:id, core.current_workspace(), :run, :message, :kind, 'after_approval') "
    "ON CONFLICT (run_id, kind) DO NOTHING"
)
SELECT_REPLY = text("SELECT id FROM agent.reply WHERE run_id = :run AND kind = :kind")
INSERT_DRAFT = text(
    "INSERT INTO agent.draft (id, workspace_id, run_id, reply_id, draft_version, kind, recipient_list_ids, "
    "subject, body, facts_packet_id, number_check, content_hash, written_kind) "
    "VALUES (:id, core.current_workspace(), :run, :reply, 1, :kind, :lists, :subject, :body, :packet, "
    ":check, :hash, 'agent') ON CONFLICT (run_id, draft_version) DO NOTHING"
).bindparams(
    bindparam("lists", type_=pg.ARRAY(pg.UUID())),
    bindparam("body", type_=pg.JSONB()),
    bindparam("check", type_=pg.JSONB()),
)
WAIT_REPLY = text("UPDATE agent.reply SET state = 'waiting', approval_id = :approval WHERE id = :id")
MESSAGES_OF = text("SELECT id, message_id FROM agent.agent_run WHERE id = ANY(:ids)")
THREAD_ATTEMPTS = text("SELECT count(*) FROM agent.agent_run WHERE message_id = :message")


@dataclass(frozen=True)
class NewRun:
    message_id: UUID
    thread_id: UUID
    autonomy: str
    attempt: int = 1
    parent: UUID | None = None


@dataclass(frozen=True)
class Move:
    state: str
    waiting_on: str | None = None
    outcome: str | None = None
    finished: bool = False
    email_type: str | None = None
    classification: dict[str, object] | None = field(default=None)


@dataclass(frozen=True)
class ToolLog:
    position: int
    tool: str
    args: dict[str, object]
    output: dict[str, object]
    ms: int


def _row(found: RowMapping | None) -> RunRow | None:
    return None if found is None else RunRow(**dict(found))


async def start_run(session: AsyncSession, new: NewRun) -> RunRow:
    values = {
        "id": uuid7(),
        "message": new.message_id,
        "thread": new.thread_id,
        "attempt": new.attempt,
        "parent": new.parent,
        "autonomy": new.autonomy,
        "versions": {"graph": 1},
    }
    await session.execute(INSERT_RUN, values)
    found = await session.execute(BY_ATTEMPT, {"message": new.message_id, "attempt": new.attempt})
    return RunRow(**dict(found.mappings().one()))


async def unlink_parent(session: AsyncSession, run_id: UUID) -> None:
    await session.execute(UNLINK, {"id": run_id})


async def get_run(session: AsyncSession, run_id: UUID) -> RunRow | None:
    return _row((await session.execute(SELECT_RUN, {"id": run_id})).mappings().first())


async def latest_run(session: AsyncSession, message_id: UUID) -> RunRow | None:
    return _row((await session.execute(LATEST, {"message": message_id})).mappings().first())


async def move(session: AsyncSession, run_id: UUID, change: Move) -> bool:
    values = {
        "id": run_id,
        "state": change.state,
        "waiting_on": change.waiting_on,
        "outcome": change.outcome,
        "finished": change.finished,
        "email_type": change.email_type,
        "classification": change.classification,
    }
    done = await session.execute(MOVE, values)
    return getattr(done, "rowcount", 0) == 1


async def set_job(session: AsyncSession, run_id: UUID, job_id: int) -> None:
    await session.execute(SET_JOB, {"id": run_id, "job": job_id})


async def set_assignee(session: AsyncSession, run_id: UUID, user_id: UUID) -> None:
    await session.execute(SET_ASSIGNEE, {"id": run_id, "user": user_id})


async def assignee_of(session: AsyncSession, run_id: UUID) -> UUID | None:
    found = await session.scalar(ASSIGNEE, {"id": run_id})
    return found if isinstance(found, UUID) else None


async def add_tool_call(session: AsyncSession, run_id: UUID, log: ToolLog) -> None:
    await session.execute(ADD_CALLS, {"id": run_id, "position": log.position})
    values = {
        "id": uuid7(),
        "run": run_id,
        "position": log.position,
        "tool": log.tool,
        "input": log.args,
        "output": log.output,
        "ins": log.tool,
        "outs": f"{len(log.output)} keys",
        "ms": log.ms,
    }
    await session.execute(INSERT_CALL, values)


async def ensure_reply(session: AsyncSession, run_id: UUID, message_id: UUID, kind: str = "reply") -> UUID:
    await session.execute(INSERT_REPLY, {"id": uuid7(), "run": run_id, "message": message_id, "kind": kind})
    found: UUID = (await session.execute(SELECT_REPLY, {"run": run_id, "kind": kind})).scalar_one()
    return found


async def insert_draft(session: AsyncSession, values: dict[str, Any]) -> None:
    await session.execute(INSERT_DRAFT, {"id": uuid7(), "kind": "reply", **values})


async def hold_reply(session: AsyncSession, reply_id: UUID, approval_id: UUID) -> None:
    await session.execute(WAIT_REPLY, {"id": reply_id, "approval": approval_id})


async def attempts(session: AsyncSession, message_id: UUID) -> int:
    return int(await session.scalar(THREAD_ATTEMPTS, {"message": message_id}) or 0)


async def messages_of(session: AsyncSession, run_ids: list[UUID]) -> dict[UUID, UUID]:
    found = (await session.execute(MESSAGES_OF, {"ids": run_ids})).all()
    return {each[0]: each[1] for each in found}


# SQL of the agent's own tables: runs, tool calls, replies and drafts, every statement through text().
