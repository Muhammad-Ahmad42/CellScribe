import re
from typing import get_args

from fastapi import FastAPI

from cellscribe.core.access.route_walk import api_routes
from cellscribe.modules.intake.sources.schemas import (
    Source,
    SourceAction,
    SourceKind,
    SourceLastFile,
    SourcePage,
    SourceUpdate,
    WithheldAction,
)
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

SOURCE = (OPENAPI / "schemas" / "source.yaml").read_text(encoding="utf-8")
PAGE = (OPENAPI / "schemas" / "source-page.yaml").read_text(encoding="utf-8")
UPDATE = (OPENAPI / "schemas" / "source-update.yaml").read_text(encoding="utf-8")
WITHHELD = (OPENAPI / "schemas" / "withheld-action.yaml").read_text(encoding="utf-8")


def properties(text: str) -> set[str]:
    return keys_at(block(text, "properties:", 2), 4)


def flow_list(text: str, anchor: str) -> set[str]:
    found = re.search(re.escape(anchor) + r"\s*\[([^\]]*)\]", text)
    assert found is not None
    return {item.strip() for item in found.group(1).split(",") if item.strip()}


def test_the_models_have_exactly_the_contract_properties() -> None:
    last_file = SOURCE.split("SourceLastFile:", 1)[1]
    assert set(Source.model_fields) == properties(SOURCE)
    assert set(SourceLastFile.model_fields) == properties(last_file)
    assert set(SourcePage.model_fields) == properties(PAGE)
    assert set(SourceUpdate.model_fields) == properties(UPDATE)
    assert set(WithheldAction.model_fields) == properties(WITHHELD)


def test_the_enums_match_the_contract() -> None:
    states = flow_list(SOURCE.split("state:", 1)[1], "enum:")
    assert set(get_args(Source.model_fields["state"].annotation)) == states
    assert flow_list(SOURCE.split("allowed_actions:", 1)[1], "enum:") == set(get_args(SourceAction))
    assert flow_list(SOURCE.split("kind:", 1)[1], "enum:") == set(get_args(SourceKind))


def test_both_routes_are_mounted_as_the_contract_names_them(app: FastAPI) -> None:
    found = {
        route.operation_id: (route.path, route.methods)
        for route in api_routes(app.routes)
        if route.operation_id in {"listSources", "updateSource"}
    }
    assert found == {
        "listSources": ("/v1/workspaces/{ws}/sources", {"GET"}),
        "updateSource": ("/v1/workspaces/{ws}/sources/{sourceId}", {"PATCH"}),
    }
    paths = (OPENAPI / "paths" / "sources.yaml").read_text(encoding="utf-8")
    assert "operationId: listSources" in paths
    assert "operationId: updateSource" in (OPENAPI / "paths" / "source.yaml").read_text(encoding="utf-8")


# The sources' routes against the contract: operation IDs, paths, methods, properties and enums.
