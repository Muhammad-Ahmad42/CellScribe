import hashlib

from cellscribe.modules.intake.hook.envelope import decode, normalise_recipient
from cellscribe.modules.intake.hook.parse import header_block_size, parse_headers

MESSAGE = (
    b"From: Billing Team <Billing@Unknown-Sender.example>\r\nTo: x@y.example\r\n"
    b"Subject: Account\r\n statement\r\nMessage-ID: <A1@Unknown.example>\r\n"
    b"Auto-Submitted: auto-replied\r\n\r\nFrom: not-a-header@x\r\nbody"
)


def test_the_header_block_alone_is_read() -> None:
    parsed = parse_headers(MESSAGE)
    assert parsed.from_addr == "billing@unknown-sender.example"
    assert parsed.message_id == "<A1@Unknown.example>"
    assert parsed.thread_key == "<a1@unknown.example>"
    assert "subject" not in parsed.headers
    assert parsed.headers["auto_submitted"] == "auto-replied"
    assert "to" not in parsed.headers
    assert header_block_size(MESSAGE) == MESSAGE.index(b"\r\n\r\n")


def test_the_thread_key_follows_references_then_in_reply_to() -> None:
    both = b"References: <Root@x> <mid@x>\r\nIn-Reply-To: <mid@x>\r\nMessage-ID: <me@x>\r\n\r\n"
    assert parse_headers(both).thread_key == "<root@x>"
    reply = b"In-Reply-To: <Mid@x>\r\nMessage-ID: <me@x>\r\n\r\n"
    assert parse_headers(reply).thread_key == "<mid@x>"


def test_a_missing_or_long_message_id_becomes_the_body_hash() -> None:
    raw = b"Subject: none\r\n\r\nx"
    expected = "<sha256:" + hashlib.sha256(raw).hexdigest() + ">"
    parsed = parse_headers(raw)
    assert parsed.message_id == expected
    assert parsed.thread_key == expected
    long = b"Message-ID: <" + b"a" * 1000 + b">\r\n\r\n"
    assert parse_headers(long).message_id.startswith("<sha256:")


def test_a_long_thread_key_is_hashed() -> None:
    raw = b"References: <" + b"A" * 1000 + b">\r\nMessage-ID: <m@x>\r\n\r\n"
    key = parse_headers(raw).thread_key
    assert key == "<sha256:" + hashlib.sha256(("<" + "a" * 1000 + ">").encode()).hexdigest() + ">"


def test_several_or_broken_from_addresses_give_an_empty_address() -> None:
    assert parse_headers(b"From: a@x.example, b@x.example\r\n\r\n").from_addr == ""
    assert parse_headers(b"From: a@x.example\r\nFrom: b@x.example\r\n\r\n").from_addr == ""
    assert parse_headers(b"From: nobody\r\n\r\n").from_addr == ""
    assert parse_headers(b"\xff\xfe garbage\r\n\x00\r\n\r\n").from_addr == ""
    assert parse_headers(b"").from_addr == ""


def test_values_are_cut_and_stripped_of_nul() -> None:
    parsed = parse_headers(b"List-Id: " + b"s" * 3000 + b"\x00\r\nMessage-ID: <a\x00b@x>\r\n\r\n")
    assert len(parsed.headers["list_id"]) == 2000
    assert "\x00" not in parsed.message_id


def test_kept_names_use_underscores_and_a_deep_from_is_stored_empty() -> None:
    raw = b"Reply-To: a@x.example\r\nIn-Reply-To: <m@x>\r\nFrom: " + b"a:" * 1000 + b"a\r\n\r\n"
    parsed = parse_headers(raw)
    assert parsed.from_addr == ""
    assert {"reply_to", "in_reply_to"} <= set(parsed.headers)


def test_envelope_values_are_decoded_and_the_recipient_normalised() -> None:
    assert decode("a%20b%25%C3%A9") == "a b%é"
    assert decode("%FF%00x") == "�x"
    assert normalise_recipient("%20KPI-Reports@Mail.Example%20") == "kpi-reports@mail.example"


# Header parsing and envelope decoding: agreement A's values, from the header block only.
