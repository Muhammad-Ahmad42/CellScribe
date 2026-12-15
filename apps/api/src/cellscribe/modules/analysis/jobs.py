from collections.abc import Mapping
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind, JobSubject, PayloadIds
from cellscribe.modules.analysis.pipeline.handover import hand_over
from cellscribe.modules.analysis.pipeline.retrain import retrain
from cellscribe.modules.analysis.pipeline.runner import analyse_run
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.intake import service as intake

ANALYSE_LABELS = {
    "compare_baselines": "Compare with baselines",
    "match_signatures": "Match fault signatures",
    "rank_impact": "Rank by impact",
    "find_causes": "Find likely causes",
}


class BadPayloadError(ValueError):
    pass


def _id(context: JobContext, name: str) -> UUID | None:
    raw = context.payload.get(name)
    if raw is None:
        return None
    try:
        return UUID(str(raw))
    except ValueError as error:
        raise BadPayloadError from error


async def analyse(context: JobContext) -> None:
    run_id, load_id = _id(context, "run_id"), _id(context, "load_id")
    if run_id is not None:
        await analyse_run(context, run_id)
    elif load_id is not None:
        await hand_over(context, load_id)
    else:
        raise BadPayloadError


async def analyse_subjects(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    found: dict[int, JobSubject] = {}
    run_ids = sorted({ids["run_id"] for ids in payloads.values() if "run_id" in ids})
    loads = await store.loads_of(session, run_ids)
    for job, ids in payloads.items():
        if "run_id" in ids:
            only = loads.get(ids["run_id"], [])
            load_id = only[0] if len(only) == 1 else None
            origin = None if load_id is None else await intake.load_origin(session, load_id)
            name = None if origin is None else origin.file_name
            found[job] = JobSubject(name, load_id, "run", ids["run_id"])
        elif "load_id" in ids:
            origin = await intake.load_origin(session, ids["load_id"])
            name = None if origin is None else origin.file_name
            found[job] = JobSubject(name, ids["load_id"], "load", ids["load_id"])
    return found


KINDS: tuple[JobKind, ...] = (
    JobKind(
        "analyse",
        "workspace",
        analyse,
        "Analyse a day",
        timeout_seconds=1800,
        steps=ANALYSE_LABELS,
        subjects=analyse_subjects,
    ),
    JobKind("retrain", "workspace", retrain, "Retrain the cause model", timeout_seconds=900),
)


# The analyse job kind: a hand-over (load_id) or a run (run_id), and its subjects.
