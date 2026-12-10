from uuid import UUID

import pytest
from pydantic import BaseModel, ValidationError

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.start_route import start_route
from cellscribe.core.problems import ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.modules.admin.repository import FlagRows, MembershipRow, MeRows, OrganisationRow, UserRow
from cellscribe.modules.admin.schemas import Me, MeOrganisation, MeUser, MeWorkspace
from cellscribe.modules.admin.service import assemble_me
from cellscribe.tests.contract_text import (
    block,
    example_text,
    flow_list_after,
    flow_map_after,
    keys_at,
    schema_keys,
)

ORG = UUID("019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92")
NORTH = UUID("019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10")
SOUTH = UUID("019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35")
USER = UserRow(UUID("019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60"), "Muhammad Aziz", "m@example.com", "en")


def sample(flags: FlagRows | None = None) -> MeRows:
    return MeRows(
        user=USER,
        organisations=[OrganisationRow(ORG, "Sample Telecom", is_admin=False)],
        memberships=[
            MembershipRow(NORTH, ORG, "North region", "Asia/Riyadh", "manager"),
            MembershipRow(SOUTH, ORG, "South region", "Asia/Riyadh", "viewer"),
        ],
        flags=flags or FlagRows(),
    )


@pytest.mark.parametrize(
    ("model", "file_name"),
    [
        (Me, "me.yaml"),
        (MeUser, "me-user.yaml"),
        (MeOrganisation, "me-organisation.yaml"),
        (MeWorkspace, "me-workspace.yaml"),
    ],
)
def test_each_model_has_exactly_the_contract_properties(model: type[BaseModel], file_name: str) -> None:
    required, properties = schema_keys(file_name)
    assert set(model.model_fields) == required == properties


def test_the_body_has_the_key_structure_of_the_contract_example() -> None:
    text = example_text()
    body = assemble_me(sample()).model_dump(mode="json")
    assert set(body) == keys_at(block(text, "value:", 2), 4)
    assert set(body["user"]) == keys_at(block(text, "user:", 4), 6)
    assert {key for item in body["organisations"] for key in item} == keys_at(
        block(text, "organisations:", 4), 8
    )
    assert {key for item in body["workspaces"] for key in item} == keys_at(block(text, "workspaces:", 4), 8)


def test_capabilities_flags_and_role_text_match_the_mvp_example() -> None:
    text = example_text()
    body = assemble_me(sample()).model_dump(mode="json")
    north, south = body["workspaces"]
    assert (north["role"], south["role"]) == ("Manager", "Viewer")
    assert north["capabilities"] == flow_list_after(text, "role: Manager")
    assert south["capabilities"] == flow_list_after(text, "role: Viewer")
    assert north["flags"] == south["flags"] == flow_map_after(text, "&mvp-workspace-flags")
    organisation = body["organisations"][0]
    assert organisation["capabilities"] == ["roles.read"]
    assert organisation["flags"] == flow_map_after(text, "is_admin: false")
    assert north["start_route"] == f"/w/{NORTH}"


def test_overrides_turn_flags_on_in_their_own_scope_only() -> None:
    flags = FlagRows(organisation={ORG: {"single_sign_on": True}}, workspace={NORTH: {"alarms": True}})
    body = assemble_me(sample(flags)).model_dump(mode="json")
    assert body["organisations"][0]["flags"]["single_sign_on"] is True
    assert body["workspaces"][0]["flags"]["alarms"] is True
    assert body["workspaces"][1]["flags"]["alarms"] is False
    assert "single_sign_on" not in body["workspaces"][0]["flags"]


def test_an_organisation_admin_holds_the_organisation_capabilities() -> None:
    rows = sample()
    admin = MeRows(rows.user, [OrganisationRow(ORG, "Sample Telecom", is_admin=True)], [], rows.flags)
    body = assemble_me(admin).model_dump(mode="json")
    assert body["workspaces"] == []
    assert body["organisations"][0]["capabilities"] == [
        "organisations.manage",
        "workspaces.read",
        "workspaces.manage",
        "users.manage",
        "members.manage",
        "roles.read",
    ]


def test_a_missing_user_row_is_not_found() -> None:
    rows = sample()
    with pytest.raises(ProblemError):
        assemble_me(MeRows(None, rows.organisations, rows.memberships, rows.flags))


def test_the_start_route_falls_back_to_field_visits_then_home() -> None:
    field = {FlagName.FIELD: True}
    assert start_route(NORTH, {Capability.VISITS_READ}, field) == f"/w/{NORTH}/field-visits"
    assert start_route(NORTH, {Capability.VISITS_READ}, {}) == f"/w/{NORTH}"
    assert start_route(NORTH, set(), field) == f"/w/{NORTH}"
    assert start_route(NORTH, {Capability.ISSUES_READ, Capability.VISITS_READ}, field) == f"/w/{NORTH}"


def test_the_models_refuse_unknown_keys_and_unsafe_start_routes() -> None:
    workspace = assemble_me(sample()).workspaces[0].model_dump()
    with pytest.raises(ValidationError):
        MeWorkspace.model_validate({**workspace, "extra": 1})
    for unsafe in ("//evil.example", "/\\evil", "/w/a b", "w/x"):
        with pytest.raises(ValidationError):
            MeWorkspace.model_validate({**workspace, "start_route": unsafe})


# GET /v1/me unit tests: the models against the contract's schemas and example, flags, admin, start route.
