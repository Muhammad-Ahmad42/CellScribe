import re

import pytest
from pydantic import BaseModel

from cellscribe.core.access.field_app import FieldApp, check_app_version, load_field_app
from cellscribe.core.access.route_walk import api_routes
from cellscribe.core.config import Settings
from cellscribe.core.problems import ProblemError
from cellscribe.main import create_app
from cellscribe.modules.devices import schemas
from cellscribe.modules.devices.codes import code_hash, new_code, normalised
from cellscribe.tests.contract_text import OPENAPI, block, keys_at

ROUTES = {
    "getFieldConfig": ("/v1/public/field-config", "GET"),
    "enrolDevice": ("/v1/devices", "POST"),
    "getDeviceSession": ("/v1/devices/me", "GET"),
    "signOutDevice": ("/v1/devices/me/sign-out", "POST"),
    "listDevices": ("/v1/workspaces/{ws}/devices", "GET"),
    "revokeDevice": ("/v1/workspaces/{ws}/devices/{deviceId}", "DELETE"),
    "issueDeviceCode": ("/v1/workspaces/{ws}/device-codes", "POST"),
}
MODELS: list[tuple[str, str, type[BaseModel]]] = [
    ("device-code", "DeviceCodeCreate", schemas.DeviceCodeCreate),
    ("device-code", "DeviceCodeIssued", schemas.DeviceCodeIssued),
    ("device-code", "DeviceEnrolment", schemas.DeviceEnrolment),
    ("device-code", "DeviceEnrolled", schemas.DeviceEnrolled),
    ("device", "Device", schemas.Device),
    ("device-page", "DevicePage", schemas.DevicePage),
    ("field-config", "FieldConfig", schemas.FieldConfig),
    ("device-session", "DeviceSession", schemas.DeviceSession),
    ("device-session", "DevicePerson", schemas.DevicePerson),
    ("device-session", "DeviceWorkspace", schemas.DeviceWorkspace),
]


def contract_properties(file: str, name: str) -> set[str]:
    text = (OPENAPI / "schemas" / f"{file}.yaml").read_text(encoding="utf-8")
    start = 0 if text.startswith(f"{name}:") else text.index(f"\n{name}:\n") + 1
    rest = text[start:]
    end = re.search(r"\n[A-Za-z]", rest[1:])
    return keys_at(block(rest if end is None else rest[: end.start() + 1], "properties:", 2), 4)


def test_codes_are_40_bits_read_leniently_and_hashed() -> None:
    code = new_code()
    assert re.fullmatch(r"[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}", code)
    assert normalised("k7q2 m9xd") == normalised("K7Q2-M9XD") == "K7Q2M9XD"
    assert normalised("IL0O-AAAA") == "1100AAAA"
    assert normalised("K7Q2-M9XU") is None
    assert len(code_hash("K7Q2M9XD")) == 32


def test_the_version_floor_refuses_older_apps_with_426() -> None:
    app = FieldApp("CellScribe", "cellscribe-field", "1.3.0")
    check_app_version(app, "1.10.0")
    with pytest.raises(ProblemError) as refused:
        check_app_version(app, "1.2.9")
    assert (refused.value.kind.status, refused.value.extras.min_app_version) == (426, "1.3.0")
    assert load_field_app({"CELLSCRIBE_FIELD_SERVER_NAME": "CellScribe"}) is None


def test_the_routes_and_models_match_the_contract() -> None:
    app = create_app(Settings(environment="test", trusted_forwarders=()), None, None, None, None)
    found = {
        route.operation_id: (route.path, method)
        for route in api_routes(app.routes)
        for method in route.methods or set()
        if route.operation_id in ROUTES
    }
    assert found == ROUTES
    for file, name, model in MODELS:
        fields = {field.alias or key for key, field in model.model_fields.items()}
        assert fields == contract_properties(file, name), name


# Unit tests of the device rules: code shape and reading, the version floor, the contract's routes and fields.
