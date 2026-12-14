from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import FastAPI
from pydantic import ValidationError

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.quarantine.actions import actions_for
from cellscribe.modules.intake.quarantine.checks import parse_auth, results_pass
from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.router import router as quarantine_router
from cellscribe.modules.intake.rules.allowlist_routes import router as allowlist_router
from cellscribe.modules.intake.rules.allowlist_schemas import SenderEntryCreate
from cellscribe.modules.intake.rules.cursor import decode_cursor, encode_cursor
from cellscribe.modules.intake.rules.file_rules_routes import router as rules_router
from cellscribe.modules.intake.rules.file_rules_schemas import FileRulesUpdate

OPERATIONS = {
    "listQuarantine",
    "getQuarantinedEmail",
    "releaseQuarantinedEmail",
    "deleteQuarantinedEmail",
    "allowQuarantinedSender",
    "listAllowedSenders",
    "addAllowedSender",
    "removeAllowedSender",
    "getFileRules",
    "replaceFileRules",
}
ALL = frozenset(
    {Capability.QUARANTINE_RELEASE, Capability.QUARANTINE_DELETE, Capability.AGENT_SETTINGS_MANAGE}
)


def row(**changes: object) -> HoldRow:
    values: dict[str, object] = {
        "hold_id": uuid4(),
        "message_id": uuid4(),
        "stage": "gate",
        "reason_codes": ["sender_not_allowed"],
        "held_at": datetime.now(UTC),
        "released_by": None,
        "released_at": None,
        "from_addr": "a@x.example",
        "from_name": None,
        "subject": None,
        "received_at": datetime.now(UTC),
        "gate": "quarantine",
        "raw_key": "k",
        "auth_results": "mx; spf=pass; dkim=pass; dmarc=pass header.from=x.example",
        "body_masked": None,
        "body_removed_at": None,
        "attachment_count": 0,
    }
    return HoldRow(**{**values, **changes})  # type: ignore[arg-type]


def test_f7_every_route_of_the_part_is_mounted_with_its_operation_id() -> None:
    app = FastAPI()
    for item in (quarantine_router, allowlist_router, rules_router):
        app.include_router(item, prefix="" if item is quarantine_router else "/v1/workspaces/{ws}")
    found = {op["operationId"] for path in app.openapi()["paths"].values() for op in path.values()}
    assert found == OPERATIONS


def test_f7_authentication_pass_needs_dmarc_or_no_policy_with_spf_or_dkim() -> None:
    assert results_pass(parse_auth("x; spf=fail; dkim=fail; dmarc=pass"))
    assert not results_pass(parse_auth("x; spf=pass; dkim=pass; dmarc=fail"))
    assert results_pass(parse_auth("x; spf=pass; dmarc=none"))
    assert not results_pass(parse_auth("x; spf=none; dkim=none; dmarc=none"))
    assert results_pass(parse_auth("x; spf=pass; dkim=pass"))
    assert not results_pass(parse_auth(None))
    assert not results_pass(parse_auth("garbage"))


def test_f7_actions_withhold_release_for_an_infected_row_and_allow_sender_when_unauthenticated() -> None:
    infected = AttachmentRow("a.csv", "text/csv", 1, "infected", "infected", "Eicar", None)
    allowed, withheld = actions_for(row(), [infected], ALL, False)
    assert "release" not in allowed
    assert [item.code for item in withheld] == ["infected_attachment"]
    failed = row(reason_codes=["authentication_failed"], auth_results="x; dmarc=fail")
    allowed, withheld = actions_for(failed, [], ALL, False)
    assert allowed == ["release", "delete"]
    assert [item.code for item in withheld] == ["sender_not_authenticated"]
    assert actions_for(row(released_at=datetime.now(UTC)), [], ALL, False) == ([], [])


def test_f7_actions_for_an_address_the_allow_route_would_refuse_do_not_offer_allow_sender() -> None:
    for address in ("@x.example", "a@@x.example", "a b@x.example", "x" * 300 + "@x.example"):
        allowed, _ = actions_for(row(from_addr=address), [], ALL, False)
        assert "allow_sender" not in allowed, address


def test_j10_the_allowlist_create_model_refuses_a_domain_wildcard_and_hidden_characters() -> None:
    assert SenderEntryCreate(pattern="a@x.example").pattern == "a@x.example"
    for bad in ("a@*.example", "a\u200b@x.example", "a@x.example\n"):
        with pytest.raises(ValidationError):
            SenderEntryCreate(pattern=bad)


def test_j10_the_file_rules_update_model_takes_only_the_enum_sizes_and_each_type_once() -> None:
    row_ = {"media_type": "text/csv", "allowed": True, "max_bytes": 5_000_000}
    assert FileRulesUpdate.model_validate({"rules": [row_]}).rules[0].max_bytes == 5_000_000
    for bad in ([], [row_, row_], [{**row_, "max_bytes": 1}], [{**row_, "media_type": "application/pdf"}]):
        with pytest.raises(ValidationError):
            FileRulesUpdate.model_validate({"rules": bad})


def test_j10_the_cursor_round_trips_and_refuses_a_naive_time() -> None:
    at, ident = datetime.now(UTC), uuid4()
    assert decode_cursor(encode_cursor(at, ident)) == (at, ident)
    assert decode_cursor(None) is None
    with pytest.raises(ProblemError):
        decode_cursor("e30")


# QA units for F7 and J10: the route set, the authentication rule, the withheld actions and the models.
