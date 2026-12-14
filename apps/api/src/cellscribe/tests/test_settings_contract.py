import re
from typing import get_args

from fastapi import FastAPI
from pydantic import BaseModel

from cellscribe.core.access.route_walk import api_routes
from cellscribe.modules.normalisation import catalogue_schemas as cat
from cellscribe.modules.normalisation import maps_schemas as maps
from cellscribe.modules.normalisation import source_test_schemas as tests
from cellscribe.modules.normalisation import topology_schemas as topo
from cellscribe.modules.normalisation.settings_schemas import WithheldAction
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

SCHEMAS = OPENAPI / "schemas"
PREFIX = "/v1/workspaces/{ws}"
EXPECTED = {
    "listKpis": ("/v1/workspaces/{ws}/kpis", {"GET"}),
    "listKpiSettings": ("/v1/workspaces/{ws}/kpis/settings", {"GET"}),
    "updateKpiSetting": ("/v1/workspaces/{ws}/kpis/{slot}", {"PATCH"}),
    "listGroups": ("/v1/workspaces/{ws}/groups", {"GET"}),
    "getColumnMap": ("/v1/workspaces/{ws}/sources/{sourceId}/column-map", {"GET"}),
    "saveColumnMap": ("/v1/workspaces/{ws}/sources/{sourceId}/column-map", {"PATCH"}),
    "testSource": ("/v1/workspaces/{ws}/sources/{sourceId}/test", {"POST"}),
    "getSourceTest": ("/v1/workspaces/{ws}/sources/{sourceId}/tests/{testId}", {"GET"}),
    "listSourceTestRejects": ("/v1/workspaces/{ws}/sources/{sourceId}/tests/{testId}/rejects", {"GET"}),
    "listTopologyImports": ("/v1/workspaces/{ws}/topology-imports", {"GET"}),
    "importTopology": ("/v1/workspaces/{ws}/topology-imports", {"POST"}),
    "listTopologyImportRejects": ("/v1/workspaces/{ws}/topology-imports/{importId}/rejects", {"GET"}),
}


def section(file: str, name: str) -> str:
    text = (SCHEMAS / f"{file}.yaml").read_text(encoding="utf-8")
    start = 0 if text.startswith(f"{name}:") else text.index(f"\n{name}:\n") + 1
    rest = text[start:]
    end = re.search(r"\n[A-Za-z]", rest[1:])
    return rest if end is None else rest[: end.start() + 1]


def contract_properties(file: str, name: str) -> set[str]:
    return keys_at(block(section(file, name), "properties:", 2), 4)


def model_properties(model: type[BaseModel]) -> set[str]:
    return {field.alias or name for name, field in model.model_fields.items()}


def enum_of(file: str, name: str, key: str) -> set[str]:
    piece = section(file, name).split(f"\n    {key}:", 1)[1]
    found = re.search(r"enum:\s*\[([^\]]*)\]", piece)
    assert found is not None
    return {item.strip() for item in found.group(1).split(",")}


def test_the_models_have_exactly_the_contract_properties() -> None:
    pairs: list[tuple[str, str, type[BaseModel]]] = [
        ("column-map", "ColumnMap", maps.ColumnMap),
        ("column-map", "MappedColumn", maps.MappedColumn),
        ("column-map-update", "ColumnMapUpdate", maps.ColumnMapUpdate),
        ("column-map-update", "ColumnAssignment", maps.AssignmentIn),
        ("column-map-update", "ColumnTarget", maps.ColumnTarget),
        ("kpi-page", "KpiPage", cat.KpiPage),
        ("kpi-page", "KpiDefinition", cat.Kpi),
        ("kpi-setting-page", "KpiSettingPage", cat.KpiSettingPage),
        ("kpi-setting-page", "KpiSetting", cat.KpiSetting),
        ("kpi-setting-update", "KpiSettingUpdate", cat.KpiSettingUpdate),
        ("group-page", "GroupPage", cat.GroupPage),
        ("group-page", "Group", cat.Group),
        ("source-test", "SourceTest", tests.SourceTest),
        ("source-test-request", "SourceTestRequest", tests.SourceTestRequest),
        ("source-test-request", "SourceTestAccepted", tests.SourceTestAccepted),
        ("test-reject-page", "TestRejectPage", tests.TestRejectPage),
        ("reject-page", "RejectedRow", tests.RejectedRow),
        ("topology-import", "TopologyImport", topo.TopologyImport),
        ("topology-import", "TopologyTotals", topo.TopologyTotals),
        ("topology-import-page", "TopologyImportPage", topo.TopologyImportPage),
        ("topology-import-page", "TopologyImportAccepted", topo.TopologyImportAccepted),
        ("topology-reject-page", "TopologyRejectPage", topo.TopologyRejectPage),
        ("topology-reject-page", "TopologyRejectedRow", topo.TopologyRejectedRow),
        ("withheld-action", "WithheldAction", WithheldAction),
    ]
    for file, name, model in pairs:
        assert model_properties(model) == contract_properties(file, name), name


def test_the_enums_match_the_contract() -> None:
    assert set(get_args(maps.TargetName)) == enum_of("column-map-update", "ColumnTarget", "kind")
    assert set(get_args(maps.ColumnState)) == enum_of("column-map", "MappedColumn", "state")
    assert set(get_args(tests.TestState)) == enum_of("source-test", "SourceTest", "state")
    assert set(get_args(topo.TopologyCode)) == enum_of(
        "topology-reject-page", "TopologyRejectedRow", "reason"
    )
    assert set(get_args(tests.RejectName)) == enum_of("reject-page", "RejectedRow", "reason")


def test_every_route_is_mounted_as_the_contract_names_it(app: FastAPI) -> None:
    found = {
        route.operation_id: (route.path.removeprefix(PREFIX), route.methods)
        for route in api_routes(app.routes)
        if route.operation_id in EXPECTED
    }
    assert found == {name: (path.removeprefix(PREFIX), methods) for name, (path, methods) in EXPECTED.items()}
    for operation in EXPECTED:
        assert any(
            f"operationId: {operation}" in path.read_text("utf-8")
            for path in (OPENAPI / "paths").glob("*.yaml")
        )


# The settings routes against the contract: operation IDs, paths, methods, properties and enums.
