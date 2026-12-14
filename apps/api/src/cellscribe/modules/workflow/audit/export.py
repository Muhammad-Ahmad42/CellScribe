import csv
import io
from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi.responses import StreamingResponse
from sqlalchemy import RowMapping

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import ProblemError
from cellscribe.core.zones import local_day, zone_on
from cellscribe.modules.workflow import records
from cellscribe.modules.workflow.audit import build, reads, repository
from cellscribe.modules.workflow.audit.catalogue import label_of
from cellscribe.modules.workflow.audit.schemas import Filters
from cellscribe.modules.workflow.problems import EXPORT_TOO_LARGE

LIMIT = 10_000
GUARDED = ("=", "+", "-", "@", "\t", "\r")
HEADER = [
    "Event",
    "Time (UTC)",
    "Time (zone)",
    "Who",
    "Who kind",
    "What",
    "Kind",
    "Target",
    "Previous hash",
    "Hash",
]


def guard(cell: str) -> str:
    return f"'{cell}" if cell.startswith(GUARDED) else cell


def line(row: RowMapping, names: dict[UUID, tuple[str, bool]], workspace: UUID, zone: str) -> list[str]:
    shown = build.entry_of(workspace, row, names)
    at = row["at"]
    local = at.astimezone(ZoneInfo(zone)).isoformat(timespec="seconds")
    who_kind = "Support · CellScribe support" if shown.actor.kind == "support" else ""
    cells = [
        str(shown.seq),
        at.astimezone(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
        local,
        shown.actor.label,
        who_kind,
        label_of(str(row["action"])),
        shown.kind,
        shown.target.label if shown.target else "",
        row["prev_hash"],
        row["hash"],
    ]
    return [guard(each) for each in cells]


def stream(lines: list[list[str]]) -> Iterator[str]:
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\r\n", quoting=csv.QUOTE_MINIMAL)
    for each in lines:
        writer.writerow(each)
        yield buffer.getvalue()
        buffer.seek(0)
        buffer.truncate()


async def export(context: WorkspaceContext, filters: Filters) -> StreamingResponse:
    async with context.transaction() as session:
        window = await reads.window_of(session, filters)
        rows = await repository.rows_for_export(session, window, LIMIT + 1)
        if len(rows) > LIMIT:
            raise ProblemError(EXPORT_TOO_LARGE, f"More than {LIMIT} events match. Narrow the days.")
        names = await reads.names_for(session, rows)
        zone = await zone_on(session, datetime.now(UTC).date())
        today = local_day(datetime.now(UTC), zone)
        detail = {"filters": filters.model_dump(mode="json"), "rows": len(rows)}
        await records.write_audit(session, "audit.exported", "audit:export", detail)
    zone_name = str(zone)
    lines = [HEADER, *(line(each, names, context.workspace_id, zone_name) for each in rows)]
    headers = {"Content-Disposition": f'attachment; filename="audit-log-{today.isoformat()}.csv"'}
    return StreamingResponse(stream(lines), media_type="text/csv; charset=utf-8", headers=headers)


# exportAuditEvents: a short transaction reads up to 10,000 rows and audits the export, then the CSV streams.
