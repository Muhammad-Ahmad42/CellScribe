from fastapi import APIRouter

from cellscribe.modules.changes.routes import router as change_routes

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(change_routes)


# The changes module's router, mounted under the workspace prefix.
