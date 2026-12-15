import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

INSERT_REPORT = text(
    "INSERT INTO delivery.report (id, workspace_id, kind, title, period_start, period_end, scope, run_id, "
    "recipient_list_id, formats, pdf_theme, created_by) "
    "VALUES (:id, core.current_workspace(), :kind, :title, :first, :last, CAST(:scope AS jsonb), :run, "
    ":list, CAST(:formats AS text[]), :theme, core.current_user_id())"
)
INSERT_REPORT_RUN = text(
    "INSERT INTO delivery.report_run (workspace_id, report_id, run_id) "
    "VALUES (core.current_workspace(), :report, :run) ON CONFLICT DO NOTHING"
)
REPORT_COLUMNS = (
    "r.id, r.kind, r.title, r.period_start, r.period_end, r.scope, r.status, r.failure_stage, "
    "r.failure_reason, r.run_id, r.recipient_list_id, r.structure, r.content_hash, r.formats, r.pdf_theme, "
    "r.health_score, r.created_at, r.built_at, r.sent_at, r.failed_at, l.name AS list_name"
)
FROM_REPORT = (
    "FROM delivery.report r LEFT JOIN delivery.recipient_list l "
    "ON l.workspace_id = r.workspace_id AND l.id = r.recipient_list_id "
    "WHERE r.workspace_id = core.current_workspace()"
)
GET_REPORT = text(f"SELECT {REPORT_COLUMNS} {FROM_REPORT} AND r.id = :id")
LOCK_REPORT = text(
    "SELECT id, status, kind, title, period_start, period_end, recipient_list_id, formats, pdf_theme, "
    "run_id, scope "
    "FROM delivery.report WHERE workspace_id = core.current_workspace() AND id = :id FOR UPDATE"
)
MARK_BUILT = text(
    "UPDATE delivery.report SET status = :status, structure = CAST(:structure AS jsonb), "
    "structure_version = 1, content_hash = :hash, health_score = :health, built_at = now(), "
    "version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
MARK_FAILED = text(
    "UPDATE delivery.report SET status = 'failed', failure_stage = :stage, failure_reason = :reason, "
    "failed_at = now(), version = version + 1 WHERE workspace_id = core.current_workspace() AND id = :id"
)
MARK_SENT = text(
    "UPDATE delivery.report SET status = 'sent', sent_at = now(), version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
POLICY = text("SELECT inside_domains, reviewer_first, recipient_list_id FROM agent.delivery_policy")
LIST_ONE = text(
    "SELECT id, name, kind, status FROM delivery.recipient_list "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
MEMBERS = text(
    "SELECT address FROM delivery.recipient_list_member "
    "WHERE workspace_id = core.current_workspace() AND list_id = :id ORDER BY address"
)
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), :action, :target, CAST(:detail AS jsonb))"
)
REPORT_FOR_RUN = text(
    "SELECT id FROM delivery.report WHERE workspace_id = core.current_workspace() AND run_id = :run "
    "AND kind = 'daily' LIMIT 1"
)
LISTED_KINDS = frozenset({"daily", "weekly", "monthly", "on_demand"})
LIST_PAGE = text(
    f"SELECT {REPORT_COLUMNS} {FROM_REPORT} "
    "AND (CAST(:state AS text) IS NULL OR (:state = 'ready' AND r.status IN ('built', "
    "'waiting_for_approval', 'sent')) OR (:state = 'failed' AND r.status = 'failed') OR "
    "(:state = 'generating' AND r.status = 'generating')) "
    "AND r.kind IN ('daily', 'weekly', 'monthly', 'on_demand') "
    "AND (CAST(:kinds AS text[]) IS NULL OR r.kind = ANY(CAST(:kinds AS text[]))) "
    "AND (CAST(:day AS date) IS NULL OR CAST(:day AS date) BETWEEN r.period_start AND r.period_end) "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (r.created_at, r.id) < (CAST(:after_at AS timestamptz), "
    "CAST(:after_id AS uuid))) ORDER BY r.created_at DESC, r.id DESC LIMIT :limit"
)


@dataclass(frozen=True)
class NewReport:
    id: UUID
    kind: str
    title: str
    first: date
    last: date
    scope: Mapping[str, Any]
    run_id: UUID | None
    list_id: UUID | None
    formats: Sequence[str]
    theme: str


@dataclass(frozen=True)
class ListFilter:
    state: str | None
    kinds: Sequence[str] | None
    day: date | None
    after: tuple[Any, UUID] | None
    limit: int


async def insert_report(session: AsyncSession, new: NewReport) -> None:
    values = {
        "id": new.id,
        "kind": new.kind,
        "title": new.title,
        "first": new.first,
        "last": new.last,
        "scope": json.dumps(new.scope),
        "run": new.run_id,
        "list": new.list_id,
        "formats": "{" + ",".join(new.formats) + "}",
        "theme": new.theme,
    }
    await session.execute(INSERT_REPORT, values)
    if new.run_id is not None:
        await session.execute(INSERT_REPORT_RUN, {"report": new.id, "run": new.run_id})


async def get_report(session: AsyncSession, report_id: UUID) -> Mapping[str, Any] | None:
    row = (await session.execute(GET_REPORT, {"id": report_id})).mappings().first()
    return None if row is None else dict(row)


async def list_reports(session: AsyncSession, found: ListFilter) -> list[Mapping[str, Any]]:
    values = {
        "state": found.state,
        "kinds": None if found.kinds is None else "{" + ",".join(found.kinds) + "}",
        "day": found.day,
        "after_at": None if found.after is None else found.after[0],
        "after_id": None if found.after is None else found.after[1],
        "limit": found.limit,
    }
    return [dict(each) for each in (await session.execute(LIST_PAGE, values)).mappings().all()]


async def lock_report(session: AsyncSession, report_id: UUID) -> Mapping[str, Any] | None:
    row = (await session.execute(LOCK_REPORT, {"id": report_id})).mappings().first()
    return None if row is None else dict(row)


async def mark_built(
    session: AsyncSession, report_id: UUID, status: str, structure: Mapping[str, Any], digest: str
) -> None:
    values = {
        "id": report_id,
        "status": status,
        "structure": json.dumps(structure),
        "hash": digest,
        "health": structure.get("health_score"),
    }
    await session.execute(MARK_BUILT, values)


async def mark_failed(session: AsyncSession, report_id: UUID, stage: str, reason: str) -> None:
    await session.execute(MARK_FAILED, {"id": report_id, "stage": stage, "reason": reason})


async def mark_sent(session: AsyncSession, report_id: UUID) -> None:
    await session.execute(MARK_SENT, {"id": report_id})


async def policy(session: AsyncSession) -> Mapping[str, Any] | None:
    row = (await session.execute(POLICY)).mappings().first()
    return None if row is None else dict(row)


async def recipient_list(session: AsyncSession, list_id: UUID) -> Mapping[str, Any] | None:
    row = (await session.execute(LIST_ONE, {"id": list_id})).mappings().first()
    return None if row is None else dict(row)


async def list_addresses(session: AsyncSession, list_id: UUID) -> list[str]:
    return [str(each) for each in (await session.scalars(MEMBERS, {"id": list_id})).all()]


async def enqueue(session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str) -> int:
    return int(await session.scalar(ENQUEUE, {"kind": kind, "payload": dict(payload), "dedupe": dedupe}) or 0)


async def audit(session: AsyncSession, action: str, target: str, detail: Mapping[str, object]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": json.dumps(detail)})


async def report_for_run(session: AsyncSession, run_id: UUID) -> UUID | None:
    found = await session.scalar(REPORT_FOR_RUN, {"run": run_id})
    return None if found is None else UUID(str(found))


# Delivery's database access: reports, lists and members, policy, jobs and audit, under the workspace.
