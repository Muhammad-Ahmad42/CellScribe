from collections.abc import Mapping
from dataclasses import replace

from cellscribe.modules.analysis.models import JobHealth, StepRow
from cellscribe.modules.analysis.runs.schemas import RunStep, StepFailure, StepFigure, StepWarning
from cellscribe.modules.analysis.runs.texts import run_failure_text
from cellscribe.modules.analysis.schemas import STEP_KEYS, StepKey
from cellscribe.modules.analysis.texts import attempts_exhausted_text


def blank(key: StepKey) -> StepRow:
    return StepRow(key, "waiting", None, None, None, [], None, False)


def exhausted(health: JobHealth) -> dict[str, object]:
    attempts = health.attempts if health.attempts >= 1 else None
    return {
        "code": "attempts_exhausted",
        "text": attempts_exhausted_text(health.attempts),
        "file_name": None,
        "load_id": None,
        "rows_rejected": None,
        "attempts": attempts,
        "trace_id": None,
    }


def with_dead_job(rows: Mapping[StepKey, StepRow], health: JobHealth) -> dict[StepKey, StepRow]:
    shown = dict(rows)
    stuck = next((key for key in STEP_KEYS if shown[key].state == "running"), None)
    stuck = stuck or next((key for key in STEP_KEYS if shown[key].state == "waiting"), None)
    if stuck is None:
        return shown
    for key in STEP_KEYS[STEP_KEYS.index(stuck) + 1 :]:
        if shown[key].state == "waiting":
            shown[key] = replace(shown[key], state="not_run")
    shown[stuck] = replace(shown[stuck], state="failed", failure=exhausted(health))
    return shown


def shown_steps(rows: Mapping[StepKey, StepRow], dead: JobHealth | None) -> dict[StepKey, StepRow]:
    full = {key: rows.get(key) or blank(key) for key in STEP_KEYS}
    return full if dead is None else with_dead_job(full, dead)


def step_of(row: StepRow) -> RunStep:
    failed = row.state == "failed" and row.failure is not None
    return RunStep(
        key=row.key,
        state=row.state,
        started_at=row.started_at,
        finished_at=row.finished_at,
        done_by_load=row.done_by_load,
        figure=None if row.figure is None else StepFigure.model_validate(row.figure),
        warnings=[StepWarning.model_validate(each) for each in row.warnings],
        reason=StepFailure.model_validate(row.failure) if failed else None,
    )


def failed_step(rows: Mapping[StepKey, StepRow]) -> StepRow | None:
    return next((rows[key] for key in STEP_KEYS if rows[key].state == "failed"), None)


def failure_line(rows: Mapping[StepKey, StepRow]) -> str:
    found = failed_step(rows)
    if found is None:
        return run_failure_text(None, None)
    reason = None if found.failure is None else found.failure.get("text")
    return run_failure_text(found.key, None if reason is None else str(reason))


# A run's eight steps as E5 reads them: stored rows in order, a dead job's step shown as failed.
