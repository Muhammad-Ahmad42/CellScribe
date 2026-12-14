from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from cellscribe.core.access.workspace import WorkspaceContext, workspace_context
from cellscribe.modules.ai.facts import reads
from cellscribe.modules.ai.facts.schemas import FILE_ROWS, Fact, FactRowPage

router = APIRouter(prefix="/v1/workspaces/{ws}")
Context = Annotated[WorkspaceContext, Depends(workspace_context)]
FactId = Annotated[
    str,
    Path(
        alias="factId", pattern=r"^[a-z_]+\.[A-Za-z0-9_-]+$", max_length=64, description="The opaque fact ID."
    ),
]


@router.get(
    "/facts/{factId}",
    operation_id="getFact",
    response_model=Fact,
    response_model_by_alias=True,
    tags=["facts"],
    summary="Get the computed fact behind a figure, with its chain",
    description=(
        "The fact with its KPI, scope, period, loads, files, first 25 source rows and packet. Its owner's "
        "read capability applies; an unknown, foreign or unreadable fact answers the same 404."
    ),
)
async def get_fact(context: Context, fact_id: FactId) -> Fact:
    return await reads.get_fact(context, fact_id)


@router.get(
    "/facts/{factId}/rows",
    operation_id="listFactRows",
    response_model=FactRowPage,
    tags=["facts"],
    summary="List more of a fact's source rows",
    description="A cursor page of the rows behind a fact, with the same read check and 404 as the fact.",
)
async def list_fact_rows(
    context: Context,
    fact_id: FactId,
    limit: Annotated[int, Query(ge=1, le=200, description="How many rows a page holds.")] = FILE_ROWS,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> FactRowPage:
    return await reads.list_fact_rows(context, fact_id, cursor, limit)


# The facts routes: getFact and listFactRows, under the workspace and read by the owner's capability.
