from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.core.zones import local_day, zone_on
from cellscribe.modules.normalisation.baseline import repository
from cellscribe.modules.normalisation.baseline.compute import after, compute_baselines
from cellscribe.modules.normalisation.objects import BadPayloadError

STEPS = {"refresh": "Refresh baselines"}
BASELINE = "baseline"


async def refresh_baselines(context: JobContext) -> None:
    slot = context.payload.get("slot")
    if not isinstance(slot, int) or isinstance(slot, bool):
        raise BadPayloadError
    await context.set_step("refresh")
    async with context.transaction() as session:
        latest = await repository.latest_period(session)
        if latest is None:
            return
        day = local_day(latest, await zone_on(session, latest.date()))
        await compute_baselines(session, after(day), [slot], None, True)


KINDS: tuple[JobKind, ...] = (
    JobKind(BASELINE, "workspace", refresh_baselines, "Refresh baselines", steps=STEPS),
)


# The baseline job: after a KPI's aggregation changes, its baselines are computed again for every cell.
