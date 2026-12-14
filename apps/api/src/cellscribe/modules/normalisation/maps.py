from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import etag, require_match
from cellscribe.core.idempotency.service import Answer, run_once
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.intake.service import (
    PersonRef,
    Source,
    file_by_id,
    member_names,
    one_source,
    person_of,
)
from cellscribe.modules.normalisation import map_repository, maps_repository
from cellscribe.modules.normalisation.file_columns import Columns, last_file_columns
from cellscribe.modules.normalisation.mapping import KPI_KINDS, NEED_KPI, MapProblem, check_map
from cellscribe.modules.normalisation.maps_schemas import (
    ColumnMap,
    ColumnMapUpdate,
    MapLastFile,
    VendorPack,
)
from cellscribe.modules.normalisation.maps_view import actions, mapped_columns
from cellscribe.modules.normalisation.packs import header_key, pack_by_code
from cellscribe.modules.normalisation.settings_common import audit
from cellscribe.modules.normalisation.settings_guard import WriteGuard
from cellscribe.modules.normalisation.staging import ColumnAssignment
from cellscribe.modules.normalisation.staging import ColumnMap as SavedMap

TWICE = "This column is listed twice"


@dataclass(frozen=True)
class MapRead:
    source: Source
    saved: SavedMap
    saved_by: PersonRef | None
    saved_at: datetime | None
    object_key: str | None


async def _gather(session: AsyncSession, context: WorkspaceContext, source_id: UUID) -> MapRead:
    source = await one_source(session, context, source_id)
    saved = await map_repository.current_map(session, source_id)
    if saved is None:
        raise ProblemError(NOT_FOUND)
    meta = await maps_repository.map_meta(session, source_id, saved.version)
    who = None if meta.saved_by is None else person_of(await member_names(session), meta.saved_by)
    row = None if source.last_file is None else await file_by_id(session, source.last_file.file_id)
    return MapRead(source, saved, who, meta.saved_at, None if row is None else row.object_key)


def _assemble(context: WorkspaceContext, read: MapRead, file_columns: Columns | None) -> ColumnMap:
    last = read.source.last_file
    pack = pack_by_code(read.saved.vendor_pack)
    can_manage = Capability.SOURCES_MANAGE in context.capabilities
    allowed, held = actions(can_manage, last is not None, last is not None and last.state == "failed")
    return ColumnMap.model_validate(
        {
            "source_id": read.source.id,
            "version": read.saved.version,
            "saved_at": read.saved_at,
            "saved_by": read.saved_by,
            "vendor_pack": VendorPack(code=pack.code, label=pack.label) if pack else None,
            "last_file": None
            if last is None
            else MapLastFile(
                file_id=last.file_id, name=last.name, received_at=last.received_at, state=last.state
            ),
            "columns": mapped_columns(read.saved, file_columns),
            "allowed_actions": allowed,
            "withheld_actions": held,
        }
    )


async def get_column_map(context: WorkspaceContext, storage: Storage, source_id: UUID) -> JSONResponse:
    async with context.transaction() as session:
        read = await _gather(session, context, source_id)
    shown = _assemble(context, read, await last_file_columns(storage, read.object_key))
    return JSONResponse(shown.model_dump(mode="json"), headers={"ETag": etag(shown.version)})


def _assignments(update: ColumnMapUpdate) -> list[ColumnAssignment]:
    return [
        ColumnAssignment(
            each.header.strip(), each.target.kind, each.target.slot if each.target.kind in KPI_KINDS else None
        )
        for each in update.columns
    ]


def _extra_problems(columns: list[ColumnAssignment], known: frozenset[int]) -> list[MapProblem]:
    found: list[MapProblem] = []
    seen: set[str] = set()
    for index, each in enumerate(columns):
        pointer = f"/columns/{index}/target"
        if each.kind in KPI_KINDS and each.slot is not None and each.slot not in known:
            found.append(MapProblem(pointer, NEED_KPI))
        if header_key(each.header) in seen:
            found.append(MapProblem(pointer, TWICE))
        seen.add(header_key(each.header))
    return found


def _refuse(problems: list[MapProblem]) -> ProblemError:
    errors = [FieldError(pointer=each.pointer, detail=each.message) for each in problems]
    return ProblemError(VALIDATION, errors=errors)


async def _save(
    session: AsyncSession, context: WorkspaceContext, source_id: UUID, columns: list[ColumnAssignment]
) -> int:
    kpis = await map_repository.kpi_infos(session)
    problems = check_map(columns, kpis) + _extra_problems(columns, frozenset(kpis))
    if problems:
        raise _refuse(problems)
    saved = await map_repository.save_map(session, source_id, columns, context.user_id)
    return saved.version


async def save_column_map(
    context: WorkspaceContext, storage: Storage, source_id: UUID, guard: WriteGuard, update: ColumnMapUpdate
) -> JSONResponse:
    async with context.transaction() as session:
        before = await _gather(session, context, source_id)
    file_columns = await last_file_columns(storage, before.object_key)

    async def work(session: AsyncSession) -> Answer:
        await maps_repository.lock_map(session, source_id)
        held = await map_repository.current_map(session, source_id)
        if held is None:
            raise ProblemError(NOT_FOUND)
        require_match(guard.expected, held.version)
        new_version = await _save(session, context, source_id, _assignments(update))
        detail = {"source_id": str(source_id), "old_version": held.version, "new_version": new_version}
        shown = _assemble(context, await _gather(session, context, source_id), file_columns)
        await audit(session, "column_map.saved", f"kpi.column_map:{source_id}", detail)
        return Answer(200, shown, {"ETag": etag(shown.version)})

    return await run_once(context, guard.asked, work)


# The column map: read against the last file, and saved as a new version under If-Match with J8's rules.
