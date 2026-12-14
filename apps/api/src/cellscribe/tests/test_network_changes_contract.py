import re

from fastapi.routing import APIRoute
from pydantic import BaseModel

from cellscribe.modules.changes import schemas as change
from cellscribe.modules.changes import testpoints
from cellscribe.modules.changes import verification_schemas as verification
from cellscribe.modules.changes.routes import router as changes_router
from cellscribe.modules.network import forecast_schemas as forecast
from cellscribe.modules.network import schemas as network
from cellscribe.modules.network.routes import router as network_router
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

OPERATIONS = {
    "listBands": ("get", "/v1/workspaces/{ws}/bands"),
    "getNetworkHealth": ("get", "/v1/workspaces/{ws}/network-health"),
    "getNetworkHeatmap": ("get", "/v1/workspaces/{ws}/network-health/heatmap"),
    "listNetworkSites": ("get", "/v1/workspaces/{ws}/network-health/sites"),
    "listForecasts": ("get", "/v1/workspaces/{ws}/forecasts"),
    "listChanges": ("get", "/v1/workspaces/{ws}/changes"),
    "registerChange": ("post", "/v1/workspaces/{ws}/changes"),
    "getChange": ("get", "/v1/workspaces/{ws}/changes/{changeId}"),
    "rerunVerification": ("post", "/v1/workspaces/{ws}/changes/{changeId}/verifications"),
    "listTestPoints": ("get", "/v1/workspaces/{ws}/changes/{changeId}/test-points"),
    "getVerification": ("get", "/v1/workspaces/{ws}/verifications/{verificationId}"),
    "acceptVerification": ("post", "/v1/workspaces/{ws}/verifications/{verificationId}/acceptance"),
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
        network.BandList: ("worklist-lists.yaml", "BandList"),
        network.NetworkHealth: ("network-health.yaml", "NetworkHealth"),
        network.HeatmapPage: ("heatmap-page.yaml", "HeatmapPage"),
        network.GroupRow: ("heatmap-page.yaml", "HeatmapGroupRow"),
        network.CellRow: ("heatmap-page.yaml", "HeatmapCellRow"),
        network.Square: ("heatmap-page.yaml", "HeatmapSquare"),
        network.SitePage: ("site-page.yaml", "SitePage"),
        network.NetworkSite: ("site-page.yaml", "NetworkSite"),
        network.SiteCell: ("site-page.yaml", "SiteCell"),
        forecast.ForecastPage: ("forecast-page.yaml", "ForecastPage"),
        forecast.Forecast: ("forecast-page.yaml", "Forecast"),
        change.ChangeCreate: ("change-create.yaml", "ChangeCreate"),
        change.ChangeRow: ("change.yaml", "ChangeRow"),
        change.ChangeDetail: ("change-detail.yaml", "ChangeDetail"),
        change.VerificationRef: ("change-detail.yaml", "VerificationRef"),
        change.ChangeRunning: ("change-detail.yaml", "ChangeRunning"),
        change.ChangePage: ("change-page.yaml", "ChangePage"),
        change.ChangeCounts: ("change-page.yaml", "ChangeCounts"),
        verification.Verification: ("verification.yaml", "Verification"),
        verification.VerificationRerunAccepted: ("verification.yaml", "VerificationRerunAccepted"),
        verification.VerificationKpi: ("verification-parts.yaml", "VerificationKpi"),
        verification.VerificationCell: ("verification-parts.yaml", "VerificationCell"),
        verification.VerificationSeries: ("verification-parts.yaml", "VerificationSeries"),
        verification.VerificationCounts: ("verification-parts.yaml", "VerificationCounts"),
        verification.TimeRange: ("verification-parts.yaml", "TimeRange"),
        testpoints.PointList: ("test-plan.yaml", "TestPointList"),
        testpoints.PlannedPoint: ("test-plan.yaml", "TestPoint"),
    }
    for model, (file_name, name) in expected.items():
        fields = {each.alias or field for field, each in model.model_fields.items()}
        wanted = properties(file_name, name)
        if model is verification.Verification:
            wanted -= {"field_result"}
            fields -= {"field_result"}
        assert fields == wanted, name


def test_the_routers_serve_each_operation_at_the_contract_path() -> None:
    served = {
        route.operation_id: (sorted(route.methods or ())[0].lower(), f"/v1/workspaces/{{ws}}{route.path}")
        for each in (network_router, changes_router)
        for route in each.routes
        if isinstance(route, APIRoute)
    }
    assert served == OPERATIONS


# Unit tests: the network and change models carry the contract's properties and the routers its operations.
