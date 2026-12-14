from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName
from cellscribe.modules.analysis.v1 import episode_cells, episode_service
from cellscribe.modules.analysis.v1.episode_schemas import EpisodeCellPage, EpisodeDetail, EpisodeSeries
from cellscribe.modules.analysis.v1.shared import CODE

router = APIRouter(tags=["worklist"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_READ))]
FlaggedReader = Annotated[
    WorkspaceContext, Depends(require(Capability.ISSUES_READ, release=FlagName.WEB_WORKSPACE))
]
EpisodeId = Annotated[UUID, Path(alias="episodeId", description="The episode's ID.")]


@router.get(
    "/episodes/{episodeId}",
    operation_id="getEpisode",
    response_model=EpisodeDetail,
    summary="Get one network-wide episode",
    description=(
        "One episode with its reach, KPIs, impact per KPI and shared cause; a superseded run shows in "
        "run.superseded_by. Behind web_workspace. Needs issues.read."
    ),
)
async def get_episode(context: FlaggedReader, episode_id: EpisodeId) -> EpisodeDetail:
    return await episode_service.get_episode(context, episode_id)


@router.get(
    "/episodes/{episodeId}/series",
    operation_id="getEpisodeSeries",
    response_model=EpisodeSeries,
    summary="Get one KPI across an episode's cells",
    description=(
        "The chart, its headline and its table, over the 14 days to the episode's last day or the latest "
        "analysed day. Needs issues.read."
    ),
)
async def get_episode_series(
    context: Reader,
    episode_id: EpisodeId,
    kpi: Annotated[str | None, Query(pattern=CODE, description="One of the episode's KPI codes.")] = None,
) -> EpisodeSeries:
    return await episode_service.episode_series(context, episode_id, kpi)


@router.get(
    "/episodes/{episodeId}/cells",
    operation_id="listEpisodeCells",
    response_model=EpisodeCellPage,
    summary="List the cells an episode touched",
    description="Each cell with its member issue, ranked by impact. Needs issues.read.",
)
async def list_episode_cells(
    context: Reader,
    episode_id: EpisodeId,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The next_cursor of the page.")] = None,
) -> EpisodeCellPage:
    return await episode_cells.episode_cells(context, episode_id, cursor, limit)


# The episode routes of D3: one episode, one KPI across its cells and the page of its cells.
