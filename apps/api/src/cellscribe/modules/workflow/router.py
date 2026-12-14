from fastapi import APIRouter

from cellscribe.modules.workflow import labels
from cellscribe.modules.workflow.approvers.routes import router as approvers_router
from cellscribe.modules.workflow.audit.routes import router as audit_router
from cellscribe.modules.workflow.routes import router as approvals_router

router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(approvals_router)
router.include_router(labels.router)
router.include_router(approvers_router)
router.include_router(audit_router)


# Workflow's routes, composed from approvals, labels, approvers and the audit reads.
