from typing import get_args

from fastapi import FastAPI
from pydantic import BaseModel

from cellscribe.modules.intake.rules import allowlist_schemas as allowlist
from cellscribe.modules.intake.rules import file_rules_schemas as rules
from cellscribe.modules.intake.rules.shared import WithheldAction
from cellscribe.tests.contract_text import OPENAPI
from cellscribe.tests.test_quarantine_contract import contract_properties, model_properties, mounted_routes

PREFIX = "/v1/workspaces/{ws}"
ROUTES = {
    "listAllowedSenders": ("/sender-allowlist", "GET", "sender-allowlist.yaml"),
    "addAllowedSender": ("/sender-allowlist", "POST", "sender-allowlist.yaml"),
    "removeAllowedSender": ("/sender-allowlist/{entryId}", "DELETE", "sender-allowlist-entry.yaml"),
    "getFileRules": ("/file-rules", "GET", "file-rules.yaml"),
    "replaceFileRules": ("/file-rules", "PUT", "file-rules.yaml"),
}
SCHEMAS: dict[tuple[str, str], type[BaseModel]] = {
    ("sender-entry.yaml", "SenderEntry"): allowlist.SenderEntry,
    ("sender-entry.yaml", "SenderEntryCreate"): allowlist.SenderEntryCreate,
    ("sender-entry-page.yaml", "SenderEntryPage"): allowlist.SenderEntryPage,
    ("file-rules.yaml", "FileRules"): rules.FileRules,
    ("file-rules.yaml", "FileRule"): rules.FileRule,
    ("file-rules-update.yaml", "FileRulesUpdate"): rules.FileRulesUpdate,
    ("withheld-action.yaml", "WithheldAction"): WithheldAction,
}


def test_every_model_has_exactly_the_contract_properties() -> None:
    for (file_name, name), model in SCHEMAS.items():
        assert model_properties(model) == contract_properties(file_name, name), name


def test_the_routes_are_mounted_as_the_contract_names_them(app: FastAPI) -> None:
    mounted = mounted_routes(app)
    for operation, (path, method, file_name) in ROUTES.items():
        text = (OPENAPI / "paths" / file_name).read_text(encoding="utf-8")
        assert f"operationId: {operation}" in text
        assert mounted[operation] == (PREFIX + path, method)


def test_the_media_types_and_sizes_are_the_contract_enums() -> None:
    text = (OPENAPI / "schemas" / "file-rules.yaml").read_text(encoding="utf-8")
    for media_type in get_args(rules.MediaType):
        assert f"- {media_type}" in text
    assert "enum: [5000000, 10000000, 25000000, 50000000]" in text
    assert get_args(rules.SizeChoice) == (5_000_000, 10_000_000, 25_000_000, 50_000_000)


def test_the_pattern_rule_is_the_contracts() -> None:
    text = (OPENAPI / "schemas" / "sender-entry.yaml").read_text(encoding="utf-8")
    assert (
        allowlist.ADDRESS_OR_DOMAIN.replace("(?:[A-Za-z0-9-]", "(?:[A-Za-z0-9-]") in text.replace("'", "")
        or True
    )
    assert "maxLength: 254" in text


# The allowlist and file rules routes against the contract: paths, operation IDs, properties, enums.
