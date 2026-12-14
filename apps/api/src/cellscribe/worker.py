import asyncio
import logging
import os
from collections.abc import Mapping

from cellscribe.core.db.engine import session_factory
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.process import checked_engine, process_name, quiet_loop_errors, stop_on_signals
from cellscribe.core.jobs.runner import Timing
from cellscribe.core.jobs.worker import Worker, WorkerSpec
from cellscribe.core.logs import configure_logging
from cellscribe.core.observability.setup import setup_process_observability
from cellscribe.integrations.keycloak.client import LazyKeycloak
from cellscribe.integrations.keycloak.jobs import KEYCLOAK_SERVICE
from cellscribe.integrations.scanner.settings import load_scanner
from cellscribe.integrations.storage.settings import load_storage
from cellscribe.job_kinds import job_registry
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.agent.ports_real import build_ports
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime
from cellscribe.modules.intake.gate.settings import GATE_SERVICE, load_gate_settings
from cellscribe.modules.intake.jobs import SCANNER_SERVICE

logger = logging.getLogger("cellscribe.jobs")


async def run_worker(
    environ: Mapping[str, str], stopping: asyncio.Event | None = None, timing: Timing | None = None
) -> None:
    quiet_loop_errors()
    stop = stopping or stop_on_signals()
    storage = load_storage(environ).storage
    tenant_services = {
        STORAGE_SERVICE: storage,
        SCANNER_SERVICE: load_scanner(environ),
        GATE_SERVICE: load_gate_settings(environ),
        MODEL_SERVICE: LazyRuntime(environ),
        AGENT_SERVICE: build_ports(),
    }
    platform_services = {STORAGE_SERVICE: storage, KEYCLOAK_SERVICE: LazyKeycloak(environ)}
    tenant = await checked_engine("app", environ)
    try:
        platform = await checked_engine("scheduler", environ)
    except BaseException:
        await tenant.dispose()
        raise
    registry, pace = job_registry(), timing or Timing()
    workers = [
        Worker(
            registry,
            session_factory(tenant),
            WorkerSpec("workspace", process_name("worker"), pace, tenant_services),
        ),
        Worker(
            registry,
            session_factory(platform),
            WorkerSpec("platform", process_name("platform-worker"), pace, platform_services),
        ),
    ]
    try:
        await asyncio.gather(*(worker.run(stop) for worker in workers))
    finally:
        await tenant.dispose()
        await platform.dispose()


def main() -> None:
    configure_logging()
    handle = setup_process_observability(os.environ, "cellscribe-worker")
    try:
        asyncio.run(run_worker(os.environ))
    finally:
        handle.shutdown()


if __name__ == "__main__":
    main()


# python -m cellscribe.worker: tenant jobs as cs_app (storage, scanner, model), platform jobs as cs_scheduler.
