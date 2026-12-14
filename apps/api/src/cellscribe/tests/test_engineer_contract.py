import re

from fastapi import FastAPI
from pydantic import BaseModel

from cellscribe.modules.analysis.v1 import cell_schemas, episode_schemas, triage_schemas, worklist_schemas
from cellscribe.modules.analysis.v1.router import router
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

OPERATIONS = {
    "listWorklist": ("get", "/v1/workspaces/{ws}/worklist"),
    "listAssignees": ("get", "/v1/workspaces/{ws}/assignees"),
    "triageIssues": ("post", "/v1/workspaces/{ws}/issues/triage"),
    "updateIssueTriage": ("patch", "/v1/workspaces/{ws}/issues/{issueId}"),
    "getEpisode": ("get", "/v1/workspaces/{ws}/episodes/{episodeId}"),
    "getEpisodeSeries": ("get", "/v1/workspaces/{ws}/episodes/{episodeId}/series"),
    "listEpisodeCells": ("get", "/v1/workspaces/{ws}/episodes/{episodeId}/cells"),
    "getCell": ("get", "/v1/workspaces/{ws}/cells/{cellId}"),
    "listCellIssues": ("get", "/v1/workspaces/{ws}/cells/{cellId}/issues"),
    "listCellNeighbours": ("get", "/v1/workspaces/{ws}/cells/{cellId}/neighbours"),
    "listCellEvents": ("get", "/v1/workspaces/{ws}/cells/{cellId}/events"),
    "getKpiSummary": ("get", "/v1/workspaces/{ws}/kpis/summary"),
}


def properties(file_name: str, schema: str) -> set[str]:
    text = (OPENAPI / "schemas" / file_name).read_text(encoding="utf-8")
    start = text.index(f"\n{schema}:") + 1 if f"\n{schema}:" in text else 0
    rest = text[start:]
    end = re.search(r"\n[A-Za-z]+:", rest[len(schema) + 2 :])
    body = rest if end is None else rest[: end.start() + len(schema) + 2]
    return keys_at(block(body, "properties:", 2), 4)


def test_the_models_have_exactly_the_contract_properties() -> None:
    expected: dict[type[BaseModel], tuple[str, str]] = {
        worklist_schemas.WorklistPage: ("worklist-page.yaml", "WorklistPage"),
        worklist_schemas.WorklistIssueRow: ("worklist-row.yaml", "WorklistIssueRow"),
        worklist_schemas.WorklistEpisodeRow: ("worklist-row.yaml", "WorklistEpisodeRow"),
        triage_schemas.IssueTriage: ("issue-triage.yaml", "IssueTriage"),
        triage_schemas.IssueTriageUpdate: ("issue-triage.yaml", "IssueTriageUpdate"),
        triage_schemas.EpisodeTriage: ("issue-triage.yaml", "EpisodeTriage"),
        triage_schemas.IssueTriageBatch: ("issue-triage-batch.yaml", "IssueTriageBatch"),
        triage_schemas.IssueTriageResults: ("issue-triage-batch.yaml", "IssueTriageResults"),
        triage_schemas.IssueTriageResult: ("issue-triage-batch.yaml", "IssueTriageResult"),
        triage_schemas.AssigneeList: ("worklist-lists.yaml", "AssigneeList"),
        episode_schemas.EpisodeDetail: ("episode-detail.yaml", "EpisodeDetail"),
        episode_schemas.EpisodeSeries: ("episode-series.yaml", "EpisodeSeries"),
        episode_schemas.EpisodeCellPage: ("episode-cell-page.yaml", "EpisodeCellPage"),
        episode_schemas.EpisodeCell: ("episode-cell-page.yaml", "EpisodeCell"),
        cell_schemas.CellDetail: ("cell-detail.yaml", "CellDetail"),
        cell_schemas.CellOpenIssue: ("cell-detail.yaml", "CellOpenIssue"),
        cell_schemas.CellIssuePage: ("cell-issue-page.yaml", "CellIssuePage"),
        cell_schemas.CellIssue: ("cell-issue-page.yaml", "CellIssue"),
        cell_schemas.CellIssueVerdict: ("cell-issue-page.yaml", "CellIssueVerdict"),
        cell_schemas.CellNeighbours: ("cell-neighbours.yaml", "CellNeighbours"),
        cell_schemas.CellNeighbour: ("cell-neighbours.yaml", "CellNeighbour"),
        cell_schemas.NeighbourFinding: ("cell-neighbours.yaml", "NeighbourFinding"),
        cell_schemas.CellEventPage: ("cell-event-page.yaml", "CellEventPage"),
        cell_schemas.CellEvent: ("cell-event-page.yaml", "CellEvent"),
        cell_schemas.KpiSummary: ("kpi-summary.yaml", "KpiSummary"),
    }
    for model, (file_name, name) in expected.items():
        fields = {each.alias or field for field, each in model.model_fields.items()}
        assert fields == properties(file_name, name), name


def test_the_router_serves_each_operation_at_the_contract_path() -> None:
    app = FastAPI()
    app.include_router(router)
    served = {
        step["operationId"]: (method, path)
        for path, methods in app.openapi()["paths"].items()
        for method, step in methods.items()
    }
    assert served == OPERATIONS


# Unit tests: the engineer-view models carry the contract's properties and the router its operations.
