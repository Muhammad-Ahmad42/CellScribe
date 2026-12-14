import re

from pydantic import BaseModel

from cellscribe.modules.analysis.runs import cells_schemas, run_schemas, schemas
from cellscribe.tests.contract_text import OPENAPI, block, keys_at


def properties(file_name: str, schema: str) -> set[str]:
    text = (OPENAPI / "schemas" / file_name).read_text(encoding="utf-8")
    start = text.index(f"\n{schema}:") + 1 if f"\n{schema}:" in text else 0
    rest = text[start:]
    end = re.search(r"\n[A-Za-z]+:", rest[len(schema) + 2 :])
    body = rest if end is None else rest[: end.start() + len(schema) + 2]
    return keys_at(block(body, "properties:", 2), 4)


def test_the_run_models_have_exactly_the_contract_properties() -> None:
    expected: dict[type[BaseModel], tuple[str, str]] = {
        run_schemas.Run: ("run.yaml", "Run"),
        run_schemas.RunListItem: ("run-list-item.yaml", "RunListItem"),
        run_schemas.RunPage: ("run-page.yaml", "RunPage"),
        run_schemas.RunScopeFull: ("run-scope.yaml", "RunScope"),
        schemas.RunScopeSummary: ("run-scope.yaml", "RunScopeSummary"),
        run_schemas.RunSummary: ("run-summary.yaml", "RunSummary"),
        run_schemas.NoteCounts: ("run-summary.yaml", "NoteCounts"),
        run_schemas.FigureCounts: ("run-summary.yaml", "FigureCounts"),
        run_schemas.RunsStarted: ("runs-started.yaml", "RunsStarted"),
        run_schemas.RunCommandAccepted: ("runs-started.yaml", "RunCommandAccepted"),
        schemas.RunStep: ("run-step.yaml", "RunStep"),
        schemas.StepFigure: ("run-step-parts.yaml", "StepFigure"),
        schemas.StepWarning: ("run-step-parts.yaml", "StepWarning"),
        schemas.StepFailure: ("run-step-parts.yaml", "StepFailure"),
        schemas.RunFile: ("run-file.yaml", "RunFile"),
        schemas.StaleMark: ("stale-mark.yaml", "StaleMark"),
        schemas.MissingReason: ("missing-reason.yaml", "MissingReason"),
        schemas.SeverityCounts: ("severity-counts.yaml", "SeverityCounts"),
        schemas.WithheldAction: ("withheld-action.yaml", "WithheldAction"),
        schemas.JobRef: ("job-ref.yaml", "JobRef"),
        cells_schemas.RunRequest: ("run-request.yaml", "RunRequest"),
        cells_schemas.RunCellsList: ("run-cells.yaml", "RunCellsList"),
        cells_schemas.RunCellsGroup: ("run-cells.yaml", "RunCellsGroup"),
    }
    for model, (file_name, name) in expected.items():
        assert set(model.model_fields) == properties(file_name, name), name


def test_the_partial_mark_has_the_contract_properties_the_runs_api_sends() -> None:
    wanted = properties("partial-mark.yaml", "PartialMark")
    assert set(schemas.PartialMark.model_fields) == wanted - {"missing"}


def test_the_started_run_item_carries_its_own_job() -> None:
    assert set(schemas.StartedRun.model_fields) == {"id", "day", "job"}


# Unit test: the runs API's response and request models carry exactly the contract's properties.
