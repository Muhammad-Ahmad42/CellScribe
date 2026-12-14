from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.intake.service import file_subjects
from cellscribe.modules.normalisation.load import run_load
from cellscribe.modules.normalisation.rollup import map_recompute, rollup

LOAD_STEPS = {
    "mapping_columns": "Checking columns",
    "loading_rows": "Loading rows",
    "scoring_health": "Scoring data health",
}
KINDS: tuple[JobKind, ...] = (
    JobKind(
        "load",
        "workspace",
        run_load,
        "Load a file",
        timeout_seconds=1800,
        steps=LOAD_STEPS,
        subjects=file_subjects,
    ),
    JobKind("rollup", "workspace", rollup, "Roll up groups"),
    JobKind("map_recompute", "workspace", map_recompute, "Recompute a KPI"),
)


# The load job and its followers (rollup, map recompute), registered in job_kinds.py.
