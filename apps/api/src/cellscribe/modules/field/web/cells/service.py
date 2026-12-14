import base64
import binascii
import json
from collections.abc import Mapping

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.authz.roles import Role
from cellscribe.core.etags import IfMatch, etag
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, VALIDATION, FieldError, ProblemError, ProblemExtras
from cellscribe.modules.field.web.cells.schemas import (
    Action,
    CellCorrection,
    CellPage,
    CellRow,
    GroupOut,
    SiteOut,
)
from cellscribe.modules.field.web.schemas_common import WithheldAction
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import CellFilter, GroupInfo, PublishedCell

NOT_ASSIGNED = "A field engineer opens only the cells of a visit assigned to them."
NOT_ALLOWED = "Only a workspace administrator can import or correct cells."
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), 'cell.corrected', :target, CAST(:detail AS jsonb))"
)


def encode_cursor(name: str) -> str:
    raw = json.dumps({"name": name}, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode_cursor(cursor: str | None) -> str | None:
    if cursor is None:
        return None
    try:
        padded = cursor + "=" * (-len(cursor) % 4)
        name = json.loads(base64.urlsafe_b64decode(padded))["name"]
    except (ValueError, KeyError, TypeError, binascii.Error) as error:
        detail = "The cursor is not one this page gave."
        raise ProblemError(VALIDATION, detail, [FieldError(pointer="/cursor", detail=detail)]) from error
    if not isinstance(name, str):
        raise ProblemError(VALIDATION, "The cursor is not one this page gave.")
    return name


def _group(found: GroupInfo | None) -> GroupOut | None:
    return None if found is None else GroupOut(id=found.id, name=found.name, kind=found.kind)


def row_of(cell: PublishedCell) -> CellRow:
    site = cell.site
    place = None if site is None else SiteOut(id=site.id, code=site.code, lat=site.lat, lon=site.lon)
    return CellRow(
        **{
            name: getattr(cell, name)
            for name in CellRow.model_fields
            if name not in ("site", "region", "cluster")
        },
        site=place,
        region=_group(cell.region),
        cluster=_group(cell.cluster),
    )


def refuse_field_engineer(context: WorkspaceContext) -> None:
    if context.role is Role.FIELD_ENGINEER:
        roles = required_roles_text(Capability.CELLS_READ)
        raise ProblemError(FORBIDDEN, NOT_ASSIGNED, extras=ProblemExtras(required_roles=roles))


def page_actions(context: WorkspaceContext) -> tuple[list[Action], list[WithheldAction]]:
    if Capability.CELLS_MANAGE in context.capabilities:
        return ["import", "correct"], []
    roles = list(required_roles_text(Capability.CELLS_MANAGE))
    held = [
        WithheldAction(action=name, code="missing_capability", reason=NOT_ALLOWED, required_roles=roles)
        for name in ("import", "correct")
    ]
    return [], held


async def list_page(context: WorkspaceContext, found: CellFilter, cursor: str | None, limit: int) -> CellPage:
    refuse_field_engineer(context)
    after = decode_cursor(cursor)
    async with context.transaction() as session:
        page = await normalisation.list_cells(session, found, after, limit + 1)
    shown = page.cells[:limit]
    more = len(page.cells) > limit
    allowed, withheld = page_actions(context)
    return CellPage(
        data=[row_of(each) for each in shown],
        next_cursor=encode_cursor(shown[-1].name) if more else None,
        total=page.total,
        site_count=page.site_count,
        without_site=page.without_site,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


def _values(cell: PublishedCell, names: list[str]) -> dict[str, object]:
    place = {"site_code": "code", "latitude": "lat", "longitude": "lon"}
    found: dict[str, object] = {}
    for name in names:
        if name in place:
            found[name] = getattr(cell.site, place[name], None)
        elif name in ("region_id", "cluster_id"):
            group = getattr(cell, name.removesuffix("_id"))
            found[name] = None if group is None else str(group.id)
        else:
            found[name] = getattr(cell, name)
    return found


async def corrected(
    session: AsyncSession, cell_id: int, changes: Mapping[str, object], expected: IfMatch
) -> Answer:
    done = await normalisation.correct_cell(session, cell_id, changes, expected.allowed())
    if done is None:
        raise ProblemError(NOT_FOUND)
    old, new = done
    names = list(changes)
    detail = {"old": _values(old, names), "new": _values(new, names)}
    await session.execute(AUDIT, {"target": f"net.cell:{cell_id}", "detail": json.dumps(detail, default=str)})
    return Answer(200, row_of(new), {"ETag": etag(new.version)})


async def correct(
    context: WorkspaceContext, asked: RequestKey, cell_id: int, body: CellCorrection, expected: IfMatch
) -> JSONResponse:
    changes = body.model_dump(exclude_unset=True)

    async def work(session: AsyncSession) -> Answer:
        return await corrected(session, cell_id, changes, expected)

    return await run_once(context, asked, work)


# J9's reads and correction: a page by name with its counts and actions, and one audited, versioned write.
