from fastapi import APIRouter

from cellscribe.modules.network.routes import router as network_routes

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(network_routes)


# The network module's router, mounted under the workspace prefix.
