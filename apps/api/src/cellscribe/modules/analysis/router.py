from fastapi import APIRouter

from cellscribe.modules.analysis.results.routes import router as results_router
from cellscribe.modules.analysis.runs.routes import router as runs_router

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(runs_router)
router.include_router(results_router)


# Analysis's routes, composed from the runs routes and the results routes.
