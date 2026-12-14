import asyncio
from datetime import UTC, date, datetime, timedelta

import pytest
from cryptography.fernet import Fernet

from cellscribe.core.licence.models import LicenceState, LicenceStatus
from cellscribe.core.problems import ProblemError
from cellscribe.modules.admin.platform import crypt, outbound
from cellscribe.modules.admin.platform.deployment import read_deployment
from cellscribe.modules.admin.platform.integrations import kinds
from cellscribe.modules.commercial import plans
from cellscribe.modules.commercial.licence import licence_view, state_at
from cellscribe.modules.commercial.usage import month_bounds

NOW = datetime(2026, 12, 14, tzinfo=UTC)


@pytest.mark.parametrize(
    ("address", "public"),
    [
        ("93.184.216.34", True),
        ("10.0.0.5", False),
        ("127.0.0.1", False),
        ("169.254.169.254", False),
        ("192.168.1.1", False),
        ("::1", False),
        ("not an address", False),
    ],
)
def test_only_public_addresses_are_called(address: str, public: bool) -> None:
    assert outbound.is_public(address) is public


def test_only_full_https_addresses_pass_the_check() -> None:
    refusals = ("http://example.com", "https://user:pw@example.com", "ftp://x.example", "https://")
    for refused in (*refusals, "https://169.254.169.254/latest"):
        with pytest.raises(outbound.OutboundRefusedError):
            asyncio.run(outbound.check_address(refused))


def test_a_sealed_secret_opens_only_with_its_key() -> None:
    environ = {crypt.KEY_VARIABLE: Fernet.generate_key().decode()}
    sealed = crypt.cipher(environ).encrypt(b"typed")
    assert crypt.cipher(environ).decrypt(sealed) == b"typed"
    with pytest.raises(ProblemError):
        crypt.cipher({})
    with pytest.raises(ProblemError):
        crypt.cipher({crypt.KEY_VARIABLE: "short"})


def test_the_four_licence_states_follow_the_expiry() -> None:
    assert state_at(NOW + timedelta(days=90), NOW) == "valid"
    assert state_at(NOW + timedelta(days=30), NOW) == "expiring"
    assert state_at(NOW - timedelta(days=1), NOW) == "grace"
    assert state_at(NOW - timedelta(days=30), NOW) == "read_only"


def test_a_missing_or_invalid_licence_shows_none_and_an_expired_one_names_its_read_only_day() -> None:
    assert licence_view(LicenceStatus(state=LicenceState.MISSING), NOW) is None
    assert licence_view(LicenceStatus(state=LicenceState.INVALID, reason="x"), NOW) is None
    expired = LicenceStatus(
        state=LicenceState.EXPIRED,
        licence_id="L-1",
        customer="Sample",
        expires_at=NOW - timedelta(days=5),
        limits={"cells": 10},
        features=("ask", "Bad Id"),
    )
    shown = licence_view(expired, NOW)
    assert shown is not None
    assert (shown.state, shown.read_only_from) == ("grace", NOW + timedelta(days=25))
    assert (shown.limits.cells, shown.limits.workspaces, [each.id for each in shown.features]) == (
        10,
        None,
        ["ask"],
    )


def test_a_plans_loose_limits_are_read_safely() -> None:
    assert plans.whole(5000) == 5000
    assert plans.whole(True) is None
    assert plans.whole(-1) is None
    good = {"price": {"amount": 0.5, "currency": "USD", "per": "cell_month"}}
    assert plans.price_of(good) is not None
    assert plans.price_of({"price": {"amount": 1, "currency": "usd", "per": "month"}}) is None
    assert plans.kind_of({}, trial=True) == "pilot"
    assert plans.term_end(date(2026, 11, 1), None) == datetime(2026, 12, 1, tzinfo=UTC)


def test_months_run_from_the_first_to_the_first() -> None:
    assert month_bounds("2026-11") == (date(2026, 11, 1), date(2026, 12, 1))
    assert month_bounds("2026-12") == (date(2026, 12, 1), date(2027, 1, 1))


def test_the_connection_kinds_cover_the_contract_and_store_the_names_the_table_allows() -> None:
    assert [each.kind for each in kinds.SPECS] == [
        "servicenow",
        "jira_service_management",
        "microsoft_teams",
        "slack",
    ]
    assert {each.stored for each in kinds.SPECS} <= {"slack", "teams", "jira", "servicenow"}
    assert all(each.fields[-1].secret for each in kinds.SPECS)


def test_the_deployment_needs_a_version_and_a_model_and_reports_air_gapped_without_a_stale_flag() -> None:
    base = {
        "CELLSCRIBE_VERSION": "1.4.2",
        "CELLSCRIBE_MODEL_PRIMARY": "Gemma 4",
        "CELLSCRIBE_MODEL_RUNTIME": "vllm",
    }
    found = read_deployment({**base, "CELLSCRIBE_DEPLOYMENT_MODE": "air_gapped"})
    assert (found.mode, found.stale, found.model.runtime) == ("air_gapped", False, "vllm")
    with pytest.raises(ProblemError):
        read_deployment({**base, "CELLSCRIBE_VERSION": "latest"})
    with pytest.raises(ProblemError):
        read_deployment({"CELLSCRIBE_VERSION": "1.4.2"})


# Unit tests for the platform and commercial rules that need no database.
