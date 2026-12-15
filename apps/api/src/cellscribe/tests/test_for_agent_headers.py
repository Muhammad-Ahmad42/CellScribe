from cellscribe.modules.intake.for_agent import is_automatic
from cellscribe.modules.intake.hook.parse import parse_headers

SENDER: dict[str, object] = {"envelope_from": "ops@operator.example"}
RAW = b"From: ops@operator.example\r\nAuto-Submitted: auto-replied\r\nList-Id: <l.example>\r\n\r\n"
PLAIN = b"From: ops@operator.example\r\nSubject: Report\r\n\r\n"


def test_the_stored_auto_submitted_key_marks_a_message_automatic() -> None:
    assert is_automatic({"auto_submitted": "auto-replied"}, SENDER)
    assert is_automatic(dict(parse_headers(RAW).headers), SENDER)


def test_the_stored_list_id_key_marks_a_message_automatic() -> None:
    assert is_automatic({"list_id": "<l.example>"}, SENDER)


def test_a_plain_message_with_a_return_path_is_not_automatic() -> None:
    assert not is_automatic(dict(parse_headers(PLAIN).headers), SENDER)
    assert is_automatic({}, {"envelope_from": ""})


# Proves the agent reads the header names the hook stores, with underscores.
