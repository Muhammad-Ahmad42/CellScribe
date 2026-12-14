from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.fresh_check import require_fresh_check
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.registry import (
    ORGANISATION_CAPABILITIES,
    organisation_capabilities,
    required_roles_text,
    workspace_capabilities,
)
from cellscribe.core.authz.roles import ROLE_CODES, Role, role_text
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.problems import ProblemError
from cellscribe.core.releases import RELEASE_TIER, V2_FLAGS, FlagName, Release, flag_default
from cellscribe.tests.web_grants import WEB_GRANTS

SCHEMAS = Path(__file__).resolve().parents[5] / "packages" / "contracts" / "openapi" / "schemas"
WEB_ROLE_TEXT = {
    "OA": "Organisation admin",
    "WA": "Workspace admin",
    "MG": "Manager",
    "RV": "Reviewer",
    "EN": "Engineer",
    "FE": "Field engineer",
    "CA": "Care agent",
    "VW": "Viewer",
}
NOW = datetime(2026, 12, 10, 12, 0, tzinfo=UTC)


def contract_enum(file_name: str) -> list[str]:
    lines = (SCHEMAS / file_name).read_text(encoding="utf-8").split("enum:", 1)[1].splitlines()
    values: list[str] = []
    for line in lines[1:]:
        if not line.strip().startswith("- "):
            break
        values.append(line.strip()[2:])
    return values


def identity(**changes: object) -> IdentityClaims:
    base: dict[str, object] = {
        "issuer": "http://localhost:8180/realms/cellscribe",
        "subject": "s",
        "client": "cellscribe-web",
        "email": "a@example.com",
        "email_verified": True,
        "name": None,
        "auth_time": NOW - timedelta(minutes=2),
        "acr": "mfa",
        "amr": (),
        "identity_provider": None,
    }
    return IdentityClaims.model_validate({**base, **changes})


def test_registry_names_equal_the_contract_enum() -> None:
    assert [capability.value for capability in Capability] == contract_enum("capability.yaml")
    assert set(GRANTS) == set(Capability)


def test_organisation_capabilities_are_the_contract_first_twelve() -> None:
    assert {capability.value for capability in ORGANISATION_CAPABILITIES} == set(
        contract_enum("capability.yaml")[:12]
    )


def test_flag_names_equal_the_contract_enum() -> None:
    assert [name.value for name in FlagName] == contract_enum("flag-name.yaml")


def test_grants_equal_the_web_grants() -> None:
    codes = {code: role for role, code in ROLE_CODES.items()}
    for capability, grant in GRANTS.items():
        roles, release = WEB_GRANTS[capability.value]
        assert grant.roles == {codes[code] for code in roles.split()}, capability
        assert grant.release.value == release, capability


def test_role_text_equals_the_web_display() -> None:
    assert {ROLE_CODES[role]: role_text(role) for role in Role} == WEB_ROLE_TEXT


def test_a_viewer_holds_mvp_reads_only_at_the_mvp_tier() -> None:
    held = workspace_capabilities(Role.VIEWER, Release.MVP)
    assert Capability.AUDIT_READ in held
    assert Capability.FORECASTS_READ not in held
    assert Capability.FORECASTS_READ in workspace_capabilities(Role.VIEWER, Release.V1)
    assert not held & ORGANISATION_CAPABILITIES


def test_the_server_tier_is_v1_so_a_viewer_holds_the_v1_reads_and_no_v2_reads() -> None:
    assert RELEASE_TIER is Release.V1
    held = workspace_capabilities(Role.VIEWER)
    assert held == workspace_capabilities(Role.VIEWER, Release.V1)
    assert {Capability.AUDIT_READ, Capability.FORECASTS_READ, Capability.MANAGER_VIEWS_READ} <= held
    assert Capability.ENERGY_SAVINGS_READ not in held
    assert Capability.ENERGY_SAVINGS_READ in workspace_capabilities(Role.VIEWER, Release.V2)
    assert not held & ORGANISATION_CAPABILITIES


def test_organisation_standing_gives_organisation_capabilities_by_tier() -> None:
    mvp_admin = organisation_capabilities(is_admin=True, in_organisation=False, tier=Release.MVP)
    assert Capability.MEMBERS_MANAGE in mvp_admin
    assert Capability.SSO_MANAGE not in mvp_admin
    admin = organisation_capabilities(is_admin=True, in_organisation=False)
    assert {Capability.MEMBERS_MANAGE, Capability.SSO_MANAGE, Capability.LICENCE_MANAGE} <= admin
    assert admin == ORGANISATION_CAPABILITIES
    member = organisation_capabilities(is_admin=False, in_organisation=True)
    assert member == {Capability.ROLES_READ}
    assert organisation_capabilities(is_admin=False, in_organisation=False) == frozenset()


def test_required_roles_are_display_text_in_role_order() -> None:
    assert required_roles_text(Capability.NOTES_APPROVE) == ("Manager", "Reviewer")


def test_release_defaults_follow_the_tier() -> None:
    assert flag_default(FlagName.ALARMS, Release.MVP) is False
    assert flag_default(FlagName.ALARMS, Release.V1) is True
    assert flag_default(FlagName.ENERGY_ADVISOR, Release.V1) is False
    assert flag_default(FlagName.ENERGY_ADVISOR, Release.V2) is True
    assert flag_default(FlagName.SELF_HOSTED, Release.V2) is False


def test_release_defaults_at_the_server_tier_turn_every_v1_flag_on_and_every_v2_flag_off() -> None:
    assert flag_default(FlagName.ALARMS) is True
    assert flag_default(FlagName.SINGLE_SIGN_ON) is True
    assert flag_default(FlagName.SELF_HOSTED) is False
    assert {name for name in FlagName if not flag_default(name)} == {FlagName.SELF_HOSTED, *V2_FLAGS}


def test_a_fresh_second_factor_passes() -> None:
    require_fresh_check(identity(), 10, ("mfa",), NOW)
    require_fresh_check(identity(acr="1", amr=("pwd", "otp")), 10, ("mfa",), NOW)


@pytest.mark.parametrize(
    ("changes", "minutes"),
    [
        ({"auth_time": NOW - timedelta(minutes=11)}, 10),
        ({"auth_time": NOW - timedelta(minutes=6)}, 5),
        ({"auth_time": None}, 10),
        ({"acr": "1"}, 10),
        ({"auth_time": NOW + timedelta(minutes=5)}, 10),
    ],
)
def test_an_old_or_single_factor_check_is_refused(changes: dict[str, object], minutes: int) -> None:
    with pytest.raises(ProblemError) as caught:
        require_fresh_check(identity(**changes), minutes, ("mfa",), NOW)
    assert caught.value.kind.uri == "/problems/mfa-required"
    assert caught.value.extras.max_age_minutes == minutes


# The registry against the contract's enums and the web grants, and the fresh two-step check windows.
