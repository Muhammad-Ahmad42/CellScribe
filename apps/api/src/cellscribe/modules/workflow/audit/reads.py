import base64
import binascii
import json
import re
from datetime import UTC, date, datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import Row, RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.workflow import repository as approvals
from cellscribe.modules.workflow.audit import build, repository
from cellscribe.modules.workflow.audit.catalogue import KINDS, label_of
from cellscribe.modules.workflow.audit.repository import Window
from cellscribe.modules.workflow.audit.schemas import (
    AuditChain,
    AuditEntryPage,
    AuditEventDetail,
    ChainCheck,
    CheckFailure,
    Filters,
)
from cellscribe.modules.workflow.schemas import PersonRef
from cellscribe.modules.workflow.withheld import missing_capability

UUID_PART = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
ACTOR_FORM = rf"^(?:agent|people|support|system|(?:agent:)?{UUID_PART})$"
RETENTION_YEARS = 7
PROMPT_DAYS = 90


def refused(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


def encode_after(seq: int) -> str:
    return base64.urlsafe_b64encode(json.dumps({"seq": seq}).encode()).decode().rstrip("=")


def decode_after(cursor: str | None) -> int | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        return int(found["seq"])
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise refused("/cursor", "is not valid") from error


async def window_of(session: AsyncSession, filters: Filters) -> Window:
    if filters.kind is not None and filters.kind not in KINDS:
        raise refused("/kind", "is not one of the seven kinds")
    if filters.actor is not None and not _matches(filters.actor):
        raise refused("/actor", "is not a known actor")
    since = until = None
    today = datetime.now(UTC).date()
    if filters.since is not None:
        since = day_start(filters.since, await zone_on(session, filters.since))
    if filters.until is not None:
        end: date = filters.until + timedelta(days=1)
        until = day_start(end, await zone_on(session, today))
    return Window(filters.actor, filters.kind, since, until)


def _matches(value: str) -> bool:
    return re.fullmatch(ACTOR_FORM, value) is not None


async def names_for(session: AsyncSession, rows: list[RowMapping]) -> dict[UUID, tuple[str, bool]]:
    ids = sorted({UUID(str(each["actor"])) for each in rows if build.UUID_TEXT.fullmatch(str(each["actor"]))})
    return await repository.actor_names(session, ids) if ids else {}


async def entries(
    session: AsyncSession, context: WorkspaceContext, filters: Filters, cursor: str | None, limit: int
) -> AuditEntryPage:
    window = await window_of(session, filters)
    found, total = await repository.page(session, window, decode_after(cursor), limit + 1)
    shown = found[:limit]
    names = await names_for(session, shown)
    data = [build.entry_of(context.workspace_id, each, names) for each in shown]
    more = encode_after(data[-1].seq) if len(found) > limit and data else None
    label = None
    if filters.actor is not None and data:
        label = data[0].actor.label if filters.actor not in ("people", "agent", "support", "system") else None
    return AuditEntryPage(data=data, total=total, next_cursor=more, actor_label=label)


async def one_event(session: AsyncSession, context: WorkspaceContext, seq: int) -> AuditEventDetail:
    row = await repository.one(session, seq)
    if row is None:
        raise ProblemError(NOT_FOUND)
    names = await names_for(session, [row])
    shown = build.entry_of(context.workspace_id, row, names)
    org = await session.scalar(repository.ORG_REF, {"seq": seq})
    return AuditEventDetail(
        seq=shown.seq,
        at=shown.at,
        actor=shown.actor,
        label=label_of(str(row["action"])),
        kind=shown.kind,
        target=shown.target,
        detail_rows=build.detail_rows(row["detail"]),
        versions=None,
        hashes=None,
        text=None,
        prev_hash=row["prev_hash"],
        hash=row["hash"],
        org_ref=org is not None,
    )


async def chain(session: AsyncSession, context: WorkspaceContext) -> AuditChain:
    bounds = (await session.execute(repository.BOUNDS)).one()
    check = (await session.execute(repository.LAST_CHECK)).first()
    open_jobs = (await session.execute(repository.OPEN_CHECKS)).all()
    running = any(each.state in ("waiting", "running") for each in open_jobs)
    failed = next((each for each in open_jobs if each.state == "failed"), None)
    names = await approvals.names(session)
    allowed = Capability.AUDIT_VERIFY in context.capabilities
    last = None if check is None else _check_of(check, names)
    lost = failed if failed is not None and (last is None or failed.failed_at > last.at) else None
    return AuditChain(
        first_seq=bounds.first,
        last_seq=bounds.last,
        retention_years=RETENTION_YEARS,
        prompt_retention_days=PROMPT_DAYS,
        archived_years=[],
        last_check=last,
        check_running=running,
        last_failure=None
        if lost is None
        else CheckFailure(at=lost.failed_at, trace_id=lost.failure_trace or "unknown"),
        allowed_actions=["verify"] if allowed else [],
        withheld_actions=[]
        if allowed
        else [missing_capability("verify", Capability.AUDIT_VERIFY).model_dump()],
    )


def _check_of(row: Row[Any], names: dict[UUID, str]) -> ChainCheck:
    detail = row.detail
    asked = detail.get("requested_by")
    by = (
        None
        if asked is None
        else PersonRef(id=UUID(str(asked)), name=names.get(UUID(str(asked))) or "Former member")
    )
    broken = detail.get("broken_at")
    return ChainCheck(
        at=row.at,
        by=by,
        result="broken" if detail.get("reason") else "unbroken",
        events_checked=int(detail.get("checked") or 0),
        broken_at_seq=broken,
    )


# The audit reads: filtered pages by keyset on seq, one event, and the chain's summary and last check.
