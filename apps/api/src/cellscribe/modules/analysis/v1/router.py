from fastapi import APIRouter

from cellscribe.modules.analysis.v1.cell_routes import router as cell_router
from cellscribe.modules.analysis.v1.episode_routes import router as episode_router
from cellscribe.modules.analysis.v1.worklist_routes import router as worklist_router

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(worklist_router)
router.include_router(episode_router)
router.include_router(cell_router)


# The V1 engineer views: the worklist and its triage, an episode, a cell page and the key KPIs.
