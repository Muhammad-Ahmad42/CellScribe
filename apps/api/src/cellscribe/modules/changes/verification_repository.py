import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import BigInteger, Integer, Text

HISTORY = text(
    "SELECT id, verdict, computed_at, accepted_by, accepted_at FROM workflow.verification "
    "WHERE workspace_id = core.current_workspace() AND change_id = :change ORDER BY computed_at DESC, id DESC"
)
GET = text(
    "SELECT id, change_id, verdict, computed_at, summary, latest, version, accepted_by, accepted_at "
    "FROM workflow.verification WHERE workspace_id = core.current_workspace() AND id = :id"
)
DEMOTE = text(
    "UPDATE workflow.verification SET latest = false, version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND change_id = :change AND latest"
)
INSERT = text(
    "INSERT INTO workflow.verification (id, workspace_id, change_id, verdict, source, window_start, "
    "window_end, summary, latest) VALUES (:id, core.current_workspace(), :change, :verdict, 'oss', :first, "
    ":last, CAST(:summary AS jsonb), true)"
)
ACCEPT = text(
    "UPDATE workflow.verification SET accepted_by = core.current_user_id(), accepted_at = now(), "
    "version = version + 1 WHERE workspace_id = core.current_workspace() AND id = :id AND latest "
    "AND accepted_by IS NULL AND (CAST(:allowed AS integer[]) IS NULL "
    "OR version = ANY(CAST(:allowed AS integer[]))) RETURNING version"
).bindparams(bindparam("allowed", type_=ARRAY(Integer())))
LAST_JOBS = text(
    "SELECT DISTINCT ON (target) target, CAST(detail ->> 'job_id' AS bigint) AS job_id FROM audit.event "
    "WHERE workspace_id = core.current_workspace() AND action IN ('change.registered', 'verification.rerun') "
    "AND target = ANY(:targets) AND detail ? 'job_id' ORDER BY target, seq DESC"
).bindparams(bindparam("targets", type_=ARRAY(Text())))
OPEN_JOBS = text(
    "SELECT id, step, state FROM core.job_status(:ids) WHERE state IN ('waiting', 'running') "
    "AND (state = 'running' OR run_after <= now())"
).bindparams(bindparam("ids", type_=ARRAY(BigInteger())))
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), :action, :target, CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class NewVerification:
    id: UUID
    change_id: UUID
    verdict: str
    first: date
    last: date
    summary: str


@dataclass(frozen=True)
class Running:
    job_id: int
    step: str | None


def target_of(change_id: UUID) -> str:
    return f"workflow.change:{change_id}"


async def history(session: AsyncSession, change_id: UUID) -> list[RowMapping]:
    return list((await session.execute(HISTORY, {"change": change_id})).mappings().all())


async def get(session: AsyncSession, verification_id: UUID) -> RowMapping | None:
    return (await session.execute(GET, {"id": verification_id})).mappings().first()


async def insert(session: AsyncSession, new: NewVerification) -> None:
    await session.execute(DEMOTE, {"change": new.change_id})
    values = {
        "id": new.id,
        "change": new.change_id,
        "verdict": new.verdict,
        "first": new.first,
        "last": new.last,
        "summary": new.summary,
    }
    await session.execute(INSERT, values)


async def accept(session: AsyncSession, verification_id: UUID, allowed: list[int] | None) -> int | None:
    found = await session.scalar(ACCEPT, {"id": verification_id, "allowed": allowed})
    return None if found is None else int(found)


async def running(session: AsyncSession, change_ids: Sequence[UUID]) -> dict[UUID, Running]:
    if not change_ids:
        return {}
    targets = {target_of(each): each for each in change_ids}
    last = {
        r.target: int(r.job_id) for r in (await session.execute(LAST_JOBS, {"targets": list(targets)})).all()
    }
    if not last:
        return {}
    open_rows = (await session.execute(OPEN_JOBS, {"ids": list(last.values())})).all()
    open_by_id = {int(r.id): r.step for r in open_rows}
    return {targets[t]: Running(job, open_by_id[job]) for t, job in last.items() if job in open_by_id}


async def audit(session: AsyncSession, action: str, change_id: UUID, detail: Mapping[str, object]) -> None:
    await session.execute(
        AUDIT, {"action": action, "target": target_of(change_id), "detail": json.dumps(dict(detail))}
    )


# Reads and writes of workflow.verification, the job a change last queued, and the audit events of changes.
