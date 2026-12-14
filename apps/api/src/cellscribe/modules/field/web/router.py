from fastapi import APIRouter

from cellscribe.modules.field.web import people_routes, sessions_routes, visits_routes
from cellscribe.modules.field.web.cells import routes as cells_routes

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(visits_routes.router)
router.include_router(people_routes.router)
router.include_router(sessions_routes.router)
router.include_router(cells_routes.router)


# The field module's web routes under a workspace: visits, people and plans, sessions, cells.
