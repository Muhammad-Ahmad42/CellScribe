from fastapi import APIRouter

from cellscribe.modules.delivery.alerts.router import router as alerts_router
from cellscribe.modules.delivery.lists.router import router as lists_router
from cellscribe.modules.delivery.lists.subject import register
from cellscribe.modules.delivery.notifications.router import router as notifications_router
from cellscribe.modules.delivery.reports.routes import router as reports_router
from cellscribe.modules.delivery.reports.subject import register as register_report
from cellscribe.modules.delivery.schedules.router import router as schedules_router

register()
register_report()
router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(reports_router)
router.include_router(lists_router)
router.include_router(schedules_router)
router.include_router(alerts_router)
router.include_router(notifications_router)


# Delivery's routes, composed from the reports, lists, schedules, alert rules and notifications routes.
