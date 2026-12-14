import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from cellscribe.core.access.signed_in import subject_values
from cellscribe.core.authz.fresh_check import require_fresh_check
from cellscribe.core.identity.settings import IdentitySettings
from cellscribe.core.problems import ProblemError
from cellscribe.tests.test_bearer import claims_with
from cellscribe.tests.tokens import SETTINGS

REALM = Path(__file__).resolve().parents[5] / "infra" / "keycloak" / "realm" / "cellscribe-realm.json"
NOW = datetime(2026, 12, 10, 12, 0, tzinfo=UTC)


def realm() -> dict[str, Any]:
    found: dict[str, Any] = json.loads(REALM.read_text(encoding="utf-8"))
    return found


def client(name: str) -> dict[str, Any]:
    return next(entry for entry in realm()["clients"] if entry["clientId"] == name)


def reference_of(authenticator: str) -> str:
    document = realm()
    configs = {entry["alias"]: entry["config"] for entry in document["authenticatorConfig"]}
    for flow in document["authenticationFlows"]:
        for step in flow["authenticationExecutions"]:
            if step.get("authenticator") == authenticator:
                return str(configs[step["authenticatorConfig"]]["default.reference.value"])
    raise LookupError(authenticator)


def test_the_realm_marks_the_password_and_the_one_time_code() -> None:
    assert (reference_of("auth-username-password-form"), reference_of("auth-otp-form")) == ("pwd", "otp")


def test_the_realm_opens_the_field_client_for_pkce_only_and_closes_password_grants() -> None:
    field = client("cellscribe-field")
    assert (field["enabled"], field["publicClient"], field["standardFlowEnabled"]) == (True, True, True)
    assert field["attributes"]["pkce.code.challenge.method"] == "S256"
    assert client("admin-cli")["directAccessGrantsEnabled"] is False
    assert all(entry["directAccessGrantsEnabled"] is False for entry in realm()["clients"])


@pytest.mark.parametrize("name", ["cellscribe-web", "cellscribe-field"])
def test_each_client_carries_the_identity_provider_claim(name: str) -> None:
    mappers = {mapper["name"]: mapper["config"] for mapper in client(name)["protocolMappers"]}
    assert mappers["identity provider"]["user.session.note"] == "identity_provider"
    assert mappers["identity provider"]["claim.name"] == "identity_provider"


@pytest.mark.parametrize("values", [("0",), ("1",), ("mfa", "1")])
def test_single_factor_acr_values_are_refused(values: tuple[str, ...]) -> None:
    with pytest.raises(ValidationError, match="do not mean a second factor"):
        IdentitySettings.model_validate({**SETTINGS.model_dump(), "mfa_acr_values": values})


def test_no_acr_values_is_the_development_setting() -> None:
    assert (
        IdentitySettings.model_validate({**SETTINGS.model_dump(), "mfa_acr_values": ()}).mfa_acr_values == ()
    )


def test_a_one_time_code_in_amr_passes_the_fresh_check() -> None:
    found = claims_with(acr="1", amr=("pwd", "otp"), auth_time=NOW - timedelta(minutes=2))
    require_fresh_check(found, 10, (), NOW)


def test_a_password_only_sign_in_fails_the_fresh_check() -> None:
    found = claims_with(acr="1", amr=("pwd",), auth_time=NOW - timedelta(minutes=2))
    with pytest.raises(ProblemError) as caught:
        require_fresh_check(found, 10, (), NOW)
    assert caught.value.kind.uri == "/problems/mfa-required"


@pytest.mark.parametrize(
    ("changes", "stored"),
    [
        ({}, True),
        ({"identity_provider": "cellscribe-google"}, True),
        ({"identity_provider": "tenant-entra"}, False),
        ({"email_verified": False}, False),
    ],
)
def test_the_stored_email_verified_is_the_trust_rule(changes: dict[str, object], stored: bool) -> None:
    assert subject_values(claims_with(**changes), SETTINGS)["verified"] is stored


# M1, L3, L4 and L5: the realm's reference values and clients, acr levels refused, amr passes, B102 stored.
