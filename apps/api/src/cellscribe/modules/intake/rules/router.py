from fastapi import APIRouter

from cellscribe.modules.intake.rules.allowlist_routes import router as allowlist_router
from cellscribe.modules.intake.rules.file_rules_routes import router as file_rules_router

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(allowlist_router)
router.include_router(file_rules_router)


# The allowlist's and the file rules' routes for J10.
