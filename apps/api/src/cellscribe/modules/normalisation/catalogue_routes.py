from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.normalisation import catalogue
from cellscribe.modules.normalisation.catalogue_schemas import (
    GroupPage,
    KpiPage,
    KpiSetting,
    KpiSettingPage,
    KpiSettingUpdate,
)
from cellscribe.modules.normalisation.settings_guard import WriteGuard, write_guard

router = APIRouter(tags=["catalogue"])
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/kpis",
    operation_id="listKpis",
    response_model=KpiPage,
    summary="List the KPI catalogue",
    description="The catalogue in slot order, retired KPIs left out. Needs kpis.read.",
)
async def list_kpis(
    context: Annotated[WorkspaceContext, Depends(require(Capability.KPIS_READ))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> KpiPage:
    return await catalogue.list_kpis(context, cursor, limit)


@router.get(
    "/kpis/settings",
    operation_id="listKpiSettings",
    response_model=KpiSettingPage,
    summary="List the KPI catalogue with its limits and formulas",
    description=(
        "Each KPI with its target, alarm level, formula parts and version. The edit action is withheld "
        "without kpis.manage. Needs kpis.read."
    ),
)
async def list_kpi_settings(
    context: Annotated[WorkspaceContext, Depends(require(Capability.KPIS_READ))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> KpiSettingPage:
    return await catalogue.list_kpi_settings(context, cursor, limit)


@router.patch(
    "/kpis/{slot}",
    operation_id="updateKpiSetting",
    response_model=KpiSetting,
    summary="Change one KPI's limits or formula",
    description=(
        "A target or alarm level may be empty, a percentage stays within 0 to 100, the alarm level sits on "
        "the worse side of the target and the unit never changes. A formula change enqueues a recompute. "
        "Needs If-Match and kpis.manage."
    ),
)
async def update_kpi_setting(
    context: Annotated[WorkspaceContext, Depends(require(Capability.KPIS_MANAGE))],
    guard: Annotated[WriteGuard, Depends(write_guard)],
    slot: Annotated[int, Path(ge=1, description="The KPI's slot in the workspace's catalogue.")],
    update: KpiSettingUpdate,
) -> JSONResponse:
    return await catalogue.update_kpi_setting(context, guard, slot, update)


@router.get(
    "/groups",
    operation_id="listGroups",
    response_model=GroupPage,
    summary="List the workspace's cell groups",
    description="Groups by kind, then name, with their cell counts. Needs groups.read.",
)
async def list_groups(
    context: Annotated[WorkspaceContext, Depends(require(Capability.GROUPS_READ))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> GroupPage:
    return await catalogue.list_groups(context, cursor, limit)


# The catalogue's routes: KPIs, their settings and one KPI's update, and the cell groups.
