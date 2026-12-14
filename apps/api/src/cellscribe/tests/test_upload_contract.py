import re

from fastapi import FastAPI

from cellscribe.core.access.route_walk import api_routes
from cellscribe.modules.intake.schemas import FileAccepted, JobRef
from cellscribe.modules.intake.upload import problems
from cellscribe.tests.contract_text import OPENAPI

PATH = (OPENAPI / "paths" / "files.yaml").read_text(encoding="utf-8")
UPLOAD = (OPENAPI / "schemas" / "file-upload.yaml").read_text(encoding="utf-8")
LIMITS = (OPENAPI / "schemas" / "upload-limits.yaml").read_text(encoding="utf-8")


def test_the_upload_route_is_mounted_as_the_contract_names_it(app: FastAPI) -> None:
    assert "operationId: uploadFile" in PATH
    routes = [route for route in api_routes(app.routes) if route.operation_id == "uploadFile"]
    assert [(route.path, route.methods, route.status_code) for route in routes] == [
        ("/v1/workspaces/{ws}/files", {"POST"}, 202)
    ]


def test_the_accepted_body_has_exactly_the_contract_properties() -> None:
    accepted = UPLOAD.split("FileAccepted:", 1)[1]
    found = {
        line.strip()[:-1]
        for line in accepted.split("properties:", 1)[1].splitlines()
        if re.fullmatch(r" {4}[a-z_]+:", line)
    }
    assert set(FileAccepted.model_fields) == found == {"file", "job"}
    assert set(JobRef.model_fields) == {"id"}
    form = UPLOAD.split("FileUpload:", 1)[1].split("FileAccepted:", 1)[0]
    assert re.findall(r"^    ([a-z_]+):$", form.split("properties:", 1)[1], re.M) == [
        "file",
        "replaces_load_id",
    ]


def test_the_published_limits_match_the_contract() -> None:
    assert f"const: {problems.MAX_FILE_BYTES}" in LIMITS
    assert f"const: {problems.MAX_FILES}" in LIMITS
    assert problems.LIMITS["media_types"] == [problems.CSV_TYPE, problems.XLSX_TYPE]
    for media_type in problems.LIMITS["media_types"]:
        assert f"- {media_type}" in LIMITS


def test_the_problem_types_are_the_contract_uris() -> None:
    responses = (OPENAPI / "responses-files.yaml").read_text(encoding="utf-8")
    for kind in (problems.FILE_TOO_LARGE, problems.UNSUPPORTED_TYPE, problems.DUPLICATE_FILE):
        assert f"type: {kind.uri}" in responses
        assert f"status: {kind.status}" in responses
        assert f"title: {kind.title}" in responses


# The upload route against the contract: path, method and status, the 202 body, the limits and problem types.
