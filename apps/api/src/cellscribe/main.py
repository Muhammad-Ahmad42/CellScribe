from collections.abc import AsyncIterator, Callable
from contextlib import AbstractAsyncContextManager, asynccontextmanager

from fastapi import FastAPI

from cellscribe.core import health
from cellscribe.core.access.runtime import AccessRuntime, load_runtime
from cellscribe.core.config import Settings, load_settings
from cellscribe.core.db.login_check import refuse_unsafe_login
from cellscribe.core.error_handlers import install_error_handlers
from cellscribe.core.http_hardening import HardeningMiddleware
from cellscribe.modules.admin import router as admin_router

RuntimeLoader = Callable[[], AccessRuntime]


def lifespan_for(loader: RuntimeLoader | None) -> Callable[[FastAPI], AbstractAsyncContextManager[None]]:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        runtime = loader() if loader is not None else None
        if runtime is None:
            yield
            return
        try:
            await refuse_unsafe_login(runtime.engine)
            app.state.runtime = runtime
            yield
        finally:
            await runtime.close()

    return lifespan


def create_app(settings: Settings | None = None, runtime: RuntimeLoader | None = None) -> FastAPI:
    active = settings or load_settings()
    loader = runtime if runtime is not None or settings is not None else load_runtime
    docs = active.docs_enabled
    app = FastAPI(
        title="CellScribe API",
        version="0.1.0",
        docs_url="/docs" if docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if docs else None,
        lifespan=lifespan_for(loader),
    )
    app.state.settings = active
    app.state.runtime = None
    app.add_middleware(HardeningMiddleware, forwarders=active.trusted_forwarders)
    install_error_handlers(app)
    app.include_router(health.router)
    app.include_router(admin_router.router)
    return app


# The app factory: settings, the access runtime checked at start-up, hardening, problem+json, health, /v1/me.
