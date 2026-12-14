import os
from collections.abc import AsyncIterator, Callable
from contextlib import AbstractAsyncContextManager, asynccontextmanager

from fastapi import FastAPI

from cellscribe.core import health
from cellscribe.core.access.route_walk import refuse_missing_fresh_checks
from cellscribe.core.access.runtime import AccessRuntime, load_runtime
from cellscribe.core.config import Settings, load_settings
from cellscribe.core.db.login_check import refuse_unsafe_login
from cellscribe.core.error_containment import CellScribeApi
from cellscribe.core.error_handlers import install_error_handlers
from cellscribe.core.events import router as events_router
from cellscribe.core.events.broadcaster import Broadcaster
from cellscribe.core.events.listener import EventsRuntime, listen_conninfo
from cellscribe.core.events.timing import EventTiming
from cellscribe.core.http_hardening import HardeningMiddleware
from cellscribe.core.logs import configure_logging
from cellscribe.core.observability.setup import setup_observability
from cellscribe.core.queue import router as queue_router
from cellscribe.core.server_logs import install_server_log_filters
from cellscribe.core.worker_secrets import refuse_worker_secrets
from cellscribe.integrations.scanner.settings import load_scanner
from cellscribe.integrations.scanner.verdicts import Scanner
from cellscribe.integrations.storage import route as storage_route
from cellscribe.integrations.storage.settings import StorageRuntime, load_storage
from cellscribe.job_kinds import job_registry
from cellscribe.modules.admin import router as admin_router
from cellscribe.modules.admin.health import router as service_health_router
from cellscribe.modules.admin.library import router as library_router
from cellscribe.modules.admin.platform import router as platform_router
from cellscribe.modules.admin.settings import router as workspace_settings_router
from cellscribe.modules.admin.setup import router as setup_router
from cellscribe.modules.admin.support import router as support_router
from cellscribe.modules.agent import router as agent_router
from cellscribe.modules.ai import router as ai_router
from cellscribe.modules.ai.facts import router as facts_router
from cellscribe.modules.ai.service import LazyRuntime
from cellscribe.modules.analysis import router as analysis_router
from cellscribe.modules.analysis.v1.router import router as analysis_v1_router
from cellscribe.modules.changes.router import router as changes_router
from cellscribe.modules.commercial import router as commercial_router
from cellscribe.modules.delivery import router as delivery_router
from cellscribe.modules.delivery.branding import router as branding_router
from cellscribe.modules.delivery.preferences import router as preferences_router
from cellscribe.modules.devices import phone_router as device_phone_router
from cellscribe.modules.devices import router as devices_router
from cellscribe.modules.field.phone import router as field_phone_router
from cellscribe.modules.field.web import router as field_web_router
from cellscribe.modules.intake import router as intake_router
from cellscribe.modules.intake.hook import router as hook_router
from cellscribe.modules.intake.hook.settings import HookRuntime, load_hook
from cellscribe.modules.intake.mailboxes import router as mailboxes_router
from cellscribe.modules.intake.quarantine import router as quarantine_router
from cellscribe.modules.intake.rules import router as rules_router
from cellscribe.modules.intake.sources import router as sources_router
from cellscribe.modules.intake.upload.limits import load_upload_limits
from cellscribe.modules.knowledge import router as knowledge_router
from cellscribe.modules.manager import router as manager_router
from cellscribe.modules.network.router import router as network_router
from cellscribe.modules.normalisation import router as normalisation_router
from cellscribe.modules.workflow import router as workflow_router

ROUTERS = (
    health.router,
    storage_route.router,
    admin_router.router,
    queue_router.router,
    events_router.router,
    intake_router.router,
    hook_router.router,
    quarantine_router.router,
    rules_router.router,
    sources_router.router,
    mailboxes_router.router,
    normalisation_router.router,
    analysis_router.router,
    delivery_router.router,
    workflow_router.router,
    agent_router.router,
    facts_router.router,
    ai_router.router,
    workspace_settings_router.router,
    setup_router.router,
    library_router.router,
    preferences_router.router,
    support_router.router,
    branding_router.router,
    service_health_router.router,
    devices_router.router,
    device_phone_router.router,
    analysis_v1_router,
    network_router,
    changes_router,
    knowledge_router.router,
    manager_router.router,
    platform_router.router,
    commercial_router.router,
    field_phone_router.router,
    field_web_router.router,
)

RuntimeLoader = Callable[[], AccessRuntime]
StorageLoader = Callable[[], StorageRuntime]
HookLoader = Callable[[], HookRuntime]
ScannerLoader = Callable[[], Scanner]


def start_events(app: FastAPI, runtime: AccessRuntime) -> EventsRuntime:
    timing = getattr(app.state, "event_timing", None)
    broadcaster = Broadcaster(runtime.sessions, timing if isinstance(timing, EventTiming) else EventTiming())
    events = EventsRuntime(broadcaster, listen_conninfo(runtime.engine.url))
    events.start()
    app.state.events = broadcaster
    return events


def lifespan_for(loader: RuntimeLoader | None) -> Callable[[FastAPI], AbstractAsyncContextManager[None]]:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        runtime = loader() if loader is not None else None
        if runtime is None:
            yield
            return
        events: EventsRuntime | None = None
        try:
            await refuse_unsafe_login(runtime.engine)
            app.state.runtime = runtime
            events = start_events(app, runtime)
            yield
        finally:
            if events is not None:
                await events.stop()
            app.state.events = None
            await runtime.close()
            handle = getattr(app.state, "observability", None)
            if handle is not None:
                handle.shutdown()

    return lifespan


def attach_state(app: FastAPI, active: Settings, *, live: bool) -> None:
    if live and active.environment == "production":
        refuse_worker_secrets(os.environ)
    app.state.settings = active
    app.state.runtime = None
    app.state.events = None
    app.state.event_timing = EventTiming()
    app.state.upload_limits = load_upload_limits() if live else None
    app.state.jobs = job_registry()
    app.state.model = LazyRuntime(os.environ) if live else None


def create_app(
    settings: Settings | None = None,
    runtime: RuntimeLoader | None = None,
    storage: StorageLoader | None = None,
    hook: HookLoader | None = None,
    scanner: ScannerLoader | None = None,
) -> FastAPI:
    configure_logging()
    install_server_log_filters()
    active = settings or load_settings()
    loader = runtime if runtime is not None or settings is not None else load_runtime
    stores = storage if storage is not None or settings is not None else load_storage
    hooks = hook if hook is not None or settings is not None else load_hook
    scans = scanner if scanner is not None or settings is not None else load_scanner
    docs = active.docs_enabled
    app = CellScribeApi(
        title="CellScribe API",
        version="0.1.0",
        docs_url="/docs" if docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if docs else None,
        lifespan=lifespan_for(loader),
    )
    attach_state(app, active, live=settings is None)
    app.state.storage = stores() if stores is not None else None
    app.state.hook = hooks() if hooks is not None else None
    app.state.scanner = scans() if scans is not None else None
    app.add_middleware(HardeningMiddleware, forwarders=active.trusted_forwarders)
    install_error_handlers(app)
    for router in ROUTERS:
        app.include_router(router)
    refuse_missing_fresh_checks(app)
    app.state.observability = setup_observability(app, os.environ) if settings is None else None
    return app


# The app factory: settings, runtime, events, storage, job kinds, hardening, problem+json, routers, B116 walk.
