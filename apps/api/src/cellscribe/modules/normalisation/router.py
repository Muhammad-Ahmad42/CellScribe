from fastapi import APIRouter

from cellscribe.modules.normalisation.load_routes import router as load_router
from cellscribe.modules.normalisation.series.routes import router as series_router
from cellscribe.modules.normalisation.settings_routes import router as settings_router

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(load_router)
router.include_router(settings_router)
router.include_router(series_router)


# Normalisation's routes, composed from the load, settings and series routes.
