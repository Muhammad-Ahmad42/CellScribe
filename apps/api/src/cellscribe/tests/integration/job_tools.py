from collections.abc import Mapping
from uuid import UUID, uuid4

from cellscribe.core.jobs.registry import Handler, JobKind, JobRegistry, Scope
from cellscribe.core.jobs.runner import Timing
from cellscribe.core.jobs.worker import Worker, WorkerSpec
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database, sessions

FAST = Timing(heartbeat_seconds=0.2, grace_seconds=0.2, poll_seconds=0.1)
ENQUEUE = "SELECT core.enqueue_job(:k, CAST(:p AS jsonb), :d, NULL)"
ENQUEUE_PLATFORM = "SELECT core.enqueue_platform_job(:k, CAST(:p AS jsonb), :d, NULL)"
SCHEDULER = As(login="cs_scheduler")


def new_workspace(database: Database) -> UUID:
    with database.admin() as admin:
        return seed.workspace(admin, seed.organisation(admin))


def kind_name() -> str:
    return f"test_{uuid4().hex[:12]}"


def registry_with(name: str, handler: Handler, scope: Scope = "workspace", timeout: int = 900) -> JobRegistry:
    registry = JobRegistry()
    registry.register(JobKind(name, scope, handler, "Test job", timeout_seconds=timeout))
    return registry


def enqueue(database: Database, workspace: UUID, kind: str, dedupe: str | None = None) -> int:
    found = scalar(database, ENQUEUE, {"k": kind, "p": '{"id": 1}', "d": dedupe}, As(workspace=workspace))
    assert isinstance(found, int)
    return found


def enqueue_platform(database: Database, kind: str, payload: str = "{}") -> int:
    found = scalar(database, ENQUEUE_PLATFORM, {"k": kind, "p": payload, "d": None}, SCHEDULER)
    assert isinstance(found, int)
    return found


async def work_once(
    database: Database,
    registry: JobRegistry,
    scope: Scope = "workspace",
    services: Mapping[str, object] | None = None,
) -> bool:
    login = "cs_app" if scope == "workspace" else "cs_scheduler"
    async with sessions(database, login) as pool:
        spec = WorkerSpec(scope, f"test-{scope}", FAST, services or {})
        return await Worker(registry, pool, spec).run_once()


def job_row(database: Database, job: int) -> tuple[object, ...]:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT attempts, run_after - now(), done_at IS NOT NULL, failed_at IS NOT NULL, last_error, "
            "locked_by FROM core.job WHERE id = %s",
            (job,),
        ).fetchone()
    assert row is not None
    return tuple(row)


CHANGES = {
    "due": "UPDATE core.job SET run_after = now() WHERE id = %s",
    "stale": "UPDATE core.job SET locked_at = now() - interval '91 seconds' WHERE id = %s",
    "old": "UPDATE core.job SET done_at = now() - interval '31 days' WHERE id = %s",
}


def change_job(database: Database, job: int, change: str) -> None:
    with database.admin() as admin:
        admin.execute(CHANGES[change], (job,))


# Job test helpers: a registry of one kind, enqueue as a workspace or the scheduler, one worker pass, the row.
