import re
from typing import get_args

from fastapi import FastAPI
from pydantic import BaseModel

from cellscribe.modules.intake.quarantine import schemas
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

PREFIX = "/v1/workspaces/{ws}"
ROUTES = {
    "listQuarantine": ("/quarantine", "GET", "quarantine.yaml"),
    "getQuarantinedEmail": ("/quarantine/{emailId}", "GET", "quarantine-email.yaml"),
    "deleteQuarantinedEmail": ("/quarantine/{emailId}", "DELETE", "quarantine-email.yaml"),
    "releaseQuarantinedEmail": ("/quarantine/{emailId}/release", "POST", "quarantine-release.yaml"),
    "allowQuarantinedSender": ("/quarantine/{emailId}/allow-sender", "POST", "quarantine-allow-sender.yaml"),
}
SCHEMAS: dict[tuple[str, str], type[BaseModel]] = {
    ("quarantine-page.yaml", "QuarantinePage"): schemas.QuarantinePage,
    ("quarantine-item.yaml", "QuarantineItem"): schemas.QuarantineItem,
    ("quarantine-item.yaml", "QuarantineSender"): schemas.QuarantineSender,
    ("quarantined-email.yaml", "QuarantinedEmail"): schemas.QuarantinedEmail,
    ("quarantine-checks.yaml", "QuarantineChecks"): schemas.QuarantineChecks,
    ("quarantine-checks.yaml", "QuarantineCheck"): schemas.QuarantineCheck,
    ("quarantine-checks.yaml", "QuarantineAttachment"): schemas.QuarantineAttachment,
    ("quarantine-outcomes.yaml", "QuarantineReleaseAccepted"): schemas.QuarantineReleaseAccepted,
    ("quarantine-outcomes.yaml", "AllowlistEntry"): schemas.AllowlistEntry,
}


def mounted_routes(app: FastAPI) -> dict[str, tuple[str, str]]:
    found: dict[str, tuple[str, str]] = {}
    for path, item in app.openapi()["paths"].items():
        for method, operation in item.items():
            found[operation["operationId"]] = (path, method.upper())
    return found


def contract_properties(file_name: str, name: str) -> set[str]:
    text = "\n" + (OPENAPI / "schemas" / file_name).read_text(encoding="utf-8")
    start = text.index(f"\n{name}:\n") + 1
    rest = text[start:].splitlines()[1:]
    end = next((i for i, line in enumerate(rest) if line and not line.startswith(" ")), len(rest))
    return keys_at(block("\n".join(rest[:end]), "properties:", 2), 4)


def model_properties(model: type[BaseModel]) -> set[str]:
    return {field.serialization_alias or name for name, field in model.model_fields.items()}


def test_every_response_model_has_exactly_the_contract_properties() -> None:
    for (file_name, name), model in SCHEMAS.items():
        assert model_properties(model) == contract_properties(file_name, name), name


def test_the_authentication_check_adds_its_results_to_the_check() -> None:
    assert model_properties(schemas.AuthenticationCheck) == {"result", "results"}
    assert model_properties(schemas.AuthResults) == {"spf", "dkim", "dmarc"}


def test_the_routes_are_mounted_as_the_contract_names_them(app: FastAPI) -> None:
    mounted = mounted_routes(app)
    for operation, (path, method, file_name) in ROUTES.items():
        text = (OPENAPI / "paths" / file_name).read_text(encoding="utf-8")
        assert f"operationId: {operation}" in text
        assert mounted[operation] == (PREFIX + path, method)


def test_the_enums_match_the_contract() -> None:
    reasons = (OPENAPI / "schemas" / "hold-reason.yaml").read_text(encoding="utf-8")
    listed = {
        line.strip()[2:]
        for line in reasons.split("enum:", 1)[1].split("examples:")[0].splitlines()
        if "- " in line
    }
    assert set(get_args(schemas.HoldReason)) == listed
    assert re.search(
        r"enum: \[release, delete, allow_sender\]",
        (OPENAPI / "schemas" / "quarantined-email.yaml").read_text(),
    )


# The quarantine routes against the contract: the paths and operation IDs, response properties, enums.
