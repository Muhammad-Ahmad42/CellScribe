from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.people import UNKNOWN_NAME, person_of
from cellscribe.modules.intake.rules.allowlist_schemas import SenderEntryCreate
from cellscribe.modules.intake.rules.allowlist_service import kind_of
from cellscribe.modules.intake.rules.cursor import decode_cursor, encode_cursor
from cellscribe.modules.intake.rules.file_rules_schemas import FileRulesUpdate

CSV = {"media_type": "text/csv", "allowed": True, "max_bytes": 5_000_000}


@pytest.mark.parametrize("pattern", ["a@example.com", "@example.com", "A.B+c@Sub.Example.co.uk"])
def test_addresses_and_domains_are_accepted(pattern: str) -> None:
    assert SenderEntryCreate(pattern=pattern).pattern == pattern


@pytest.mark.parametrize(
    "pattern", ["", "ab", "example.com", "a@b", "@", "a b@example.com", "a@@example.com", "a@-x.example"]
)
def test_other_shapes_are_refused(pattern: str) -> None:
    with pytest.raises(ValidationError):
        SenderEntryCreate(pattern=pattern)


def test_hidden_and_control_characters_are_refused() -> None:
    for point in (0x202E, 0x200B, 0xFEFF, 0x07, 0x85):
        with pytest.raises(ValidationError):
            SenderEntryCreate(pattern=f"a{chr(point)}b@example.com")


def test_the_note_is_at_most_120_characters() -> None:
    assert SenderEntryCreate(pattern="a@example.com", note="n" * 120).note == "n" * 120
    with pytest.raises(ValidationError):
        SenderEntryCreate(pattern="a@example.com", note="n" * 121)


def test_a_domain_pattern_is_a_domain_kind() -> None:
    assert (kind_of("@example.com"), kind_of("a@example.com")) == ("domain", "address")


def test_file_rule_updates_take_known_types_and_sizes_once() -> None:
    assert FileRulesUpdate.model_validate({"rules": [CSV]}).rules[0].max_bytes == 5_000_000
    for rules in ([], [CSV, CSV], [{**CSV, "max_bytes": 1}], [{**CSV, "media_type": "text/plain"}]):
        with pytest.raises(ValidationError):
            FileRulesUpdate.model_validate({"rules": rules})
    with pytest.raises(ValidationError):
        FileRulesUpdate.model_validate({"rules": [CSV], "archive_limits": {}})


def test_a_cursor_round_trips_and_a_forged_one_is_refused() -> None:
    at, row = datetime(2026, 11, 18, 3, 12, tzinfo=UTC), uuid4()
    assert decode_cursor(encode_cursor(at, row)) == (at, row)
    assert decode_cursor(None) is None
    for forged in ("nope", "e30", encode_cursor(at, row)[:-3]):
        with pytest.raises(ProblemError) as caught:
            decode_cursor(forged)
        assert caught.value.kind.status == 422


def test_a_person_who_left_is_named_without_failing() -> None:
    user = uuid4()
    assert person_of({user: "Ali"}, user).name == "Ali"
    assert person_of({}, user).name == UNKNOWN_NAME
    assert person_of({}, None).name == UNKNOWN_NAME


# The rules' models and helpers without a database: patterns, notes, file rule updates, cursors, people.
