from fastapi import APIRouter

from cellscribe.modules.normalisation.catalogue_routes import router as catalogue_router
from cellscribe.modules.normalisation.maps_routes import router as maps_router
from cellscribe.modules.normalisation.topology_routes import router as topology_router

router = APIRouter()
router.include_router(catalogue_router)
router.include_router(maps_router)
router.include_router(topology_router)


# Settings routes: KPIs and their settings, groups, column maps, source tests and the site list.
