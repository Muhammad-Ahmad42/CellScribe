from fastapi import APIRouter

from cellscribe.modules.admin.platform import deployment
from cellscribe.modules.admin.platform.api_keys import router as api_keys_router
from cellscribe.modules.admin.platform.integrations import router as integrations_router
from cellscribe.modules.admin.platform.sso import router as sso_router

router = APIRouter()
router.include_router(api_keys_router.router)
router.include_router(integrations_router.router)
router.include_router(sso_router.router)
router.include_router(deployment.router)


# The platform routes as one router for main.py: keys, connections, company sign-in and the deployment.
