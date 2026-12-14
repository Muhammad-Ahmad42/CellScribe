from fastapi import APIRouter

from cellscribe.modules.delivery.alerts.router import router as alerts_router
from cellscribe.modules.delivery.lists.router import router as lists_router
from cellscribe.modules.delivery.lists.subject import register
from cellscribe.modules.delivery.notifications.router import router as notifications_router
from cellscribe.modules.delivery.outside.routes import router as outside_router
from cellscribe.modules.delivery.packs.routes import router as packs_router
from cellscribe.modules.delivery.packs.subject import register as register_pack
from cellscribe.modules.delivery.reports.routes import router as reports_router
from cellscribe.modules.delivery.reports.subject import register as register_report
from cellscribe.modules.delivery.schedules.router import router as schedules_router

register()
register_report()
register_pack()
router = APIRouter(prefix="/v1/workspaces/{ws}")
router.include_router(reports_router)
router.include_router(lists_router)
router.include_router(schedules_router)
router.include_router(alerts_router)
router.include_router(notifications_router)
router.include_router(packs_router)
router.include_router(outside_router)


# Delivery's routes: reports, lists, schedules, alert rules, notifications, packs and outside sends.
