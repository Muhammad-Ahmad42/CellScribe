import re
from typing import get_args

from fastapi import FastAPI

from cellscribe.core.access.route_walk import api_routes
from cellscribe.modules.intake.schemas import FILE_STEPS, FailureCode, FileState, FileStatus, FileStep
from cellscribe.tests.contract_text import OPENAPI, block

SCHEMA = (OPENAPI / "schemas" / "file-status.yaml").read_text(encoding="utf-8")
PATH = (OPENAPI / "paths" / "file.yaml").read_text(encoding="utf-8")


def flow_list(text: str, anchor: str) -> set[str]:
    found = re.search(re.escape(anchor) + r"\s*\[([^\]]*)\]", text)
    assert found is not None
    return {item.strip() for item in found.group(1).split(",") if item.strip()}


def listed_enum(text: str, marker: str) -> set[str]:
    lines = text.split(marker, 1)[1].split("enum:", 1)[1].splitlines()[1:]
    return {line.strip()[2:] for line in lines if line.strip().startswith("- ")} or set()


def test_file_status_has_exactly_the_contract_properties() -> None:
    lines = block(SCHEMA, "properties:", 2)
    properties = {line.strip()[:-1] for line in lines if re.fullmatch(r" {4}[a-z0-9_]+:", line)}
    assert set(FileStatus.model_fields) == properties
    assert flow_list(SCHEMA, "required:") == properties


def test_states_steps_and_codes_match_the_contract() -> None:
    assert set(get_args(FileState)) == flow_list(SCHEMA.split("state:", 1)[1], "enum:")
    assert set(get_args(FileStep)) == FILE_STEPS == listed_enum(SCHEMA, "FileStep:")
    assert set(get_args(FailureCode)) == flow_list(SCHEMA.split("FileFailure:", 1)[1], "enum:")


def test_get_file_is_mounted_as_the_contract_names_it(app: FastAPI) -> None:
    assert "operationId: getFile" in PATH
    routes = [route for route in api_routes(app.routes) if route.operation_id == "getFile"]
    assert [(route.path, route.methods) for route in routes] == [
        ("/v1/workspaces/{ws}/files/{fileId}", {"GET"})
    ]


# getFile against the contract: FileStatus's properties, its states, steps and failure codes, and the path.
