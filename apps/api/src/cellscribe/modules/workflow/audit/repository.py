from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.workflow.audit.catalogue import all_patterns, patterns_of

UUID_RE = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
PAGE = text(
    "WITH f AS (SELECT seq, at, actor, action, target, detail, encode(prev_hash, 'hex') AS prev_hash, "
    "encode(hash, 'hex') AS hash FROM audit.event WHERE "
    "(CAST(:grp AS text) IS NULL "
    " OR (:grp = 'people' AND actor ~ :uuid_re AND NOT jsonb_exists(detail, 'support_grant_id')) "
    " OR (:grp = 'agent' AND (actor = 'agent' OR actor LIKE 'agent:%')) "
    " OR (:grp = 'support' AND jsonb_exists(detail, 'support_grant_id')) "
    " OR (:grp = 'system' AND actor = 'system')) "
    "AND (CAST(:actor AS text) IS NULL OR actor = :actor) "
    "AND (CAST(:kind AS text) IS NULL "
    " OR (:kind = 'support' AND jsonb_exists(detail, 'support_grant_id')) "
    " OR (:kind = 'admin' AND NOT jsonb_exists(detail, 'support_grant_id') "
    "     AND NOT action LIKE ANY (CAST(:every AS text[]))) "
    " OR (:kind NOT IN ('support', 'admin') AND NOT jsonb_exists(detail, 'support_grant_id') "
    "     AND action LIKE ANY (CAST(:own AS text[])))) "
    "AND (CAST(:since AS timestamptz) IS NULL OR at >= :since) "
    "AND (CAST(:until AS timestamptz) IS NULL OR at < :until)) "
    "SELECT f.*, (SELECT count(*) FROM f) AS total FROM f "
    "WHERE (CAST(:after AS bigint) IS NULL OR seq < :after) ORDER BY seq DESC LIMIT :limit"
)
ONE = text(
    "SELECT seq, at, actor, action, target, detail, encode(prev_hash, 'hex') AS prev_hash, "
    "encode(hash, 'hex') AS hash FROM audit.event WHERE seq = :seq"
)
NAMES = text("SELECT user_id, display_name, is_support FROM core.audit_actor_names(CAST(:ids AS uuid[]))")
ORG_REF = text("SELECT audit.org_ref(:seq)")
BOUNDS = text("SELECT min(seq) AS first, max(seq) AS last FROM audit.event")
LAST_CHECK = text(
    "SELECT at, detail FROM audit.event WHERE action IN ('audit.verified', 'audit.verify_failed') "
    "ORDER BY seq DESC LIMIT 1"
)
RECENT_ON_DEMAND = text(
    "SELECT at FROM audit.event WHERE action IN ('audit.verified', 'audit.verify_failed') "
    "AND detail->>'requested_by' IS NOT NULL ORDER BY seq DESC LIMIT 1"
)
OPEN_CHECKS = text("SELECT id, state, failed_at, failure_trace FROM core.open_jobs_of_kind('audit_check')")


@dataclass(frozen=True)
class Window:
    actor: str | None
    kind: str | None
    since: datetime | None
    until: datetime | None


def values_of(window: Window, after: int | None, limit: int) -> dict[str, object]:
    actor = window.actor
    group = actor if actor in ("people", "agent", "support", "system") else None
    return {
        "grp": group,
        "actor": None if group is not None else actor,
        "kind": window.kind,
        "every": all_patterns(),
        "own": [] if window.kind is None else patterns_of(window.kind),
        "since": window.since,
        "until": window.until,
        "uuid_re": UUID_RE,
        "after": after,
        "limit": limit,
    }


async def page(
    session: AsyncSession, window: Window, after: int | None, limit: int
) -> tuple[list[RowMapping], int]:
    found = list((await session.execute(PAGE, values_of(window, after, limit))).mappings().all())
    return found, int(found[0]["total"]) if found else 0


async def one(session: AsyncSession, seq: int) -> RowMapping | None:
    return (await session.execute(ONE, {"seq": seq})).mappings().first()


async def rows_for_export(session: AsyncSession, window: Window, limit: int) -> list[RowMapping]:
    return (await page(session, window, None, limit))[0]


async def actor_names(session: AsyncSession, ids: list[UUID]) -> dict[UUID, tuple[str, bool]]:
    found = await session.execute(NAMES, {"ids": [str(each) for each in ids]})
    return {each.user_id: (each.display_name, bool(each.is_support)) for each in found.all()}


# The audit log's queries: one static filtered page with its total, one event, the export's rows and names.
