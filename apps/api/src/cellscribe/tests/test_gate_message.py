import asyncio
from collections.abc import AsyncIterator
from email.message import EmailMessage

import pytest

from cellscribe.modules.intake.gate.message import (
    MAX_BYTES,
    MAX_DEPTH,
    MAX_PARTS,
    MessageLimitError,
    parse_message,
    read_raw,
)


async def stream(data: bytes, step: int = 1_000_000) -> AsyncIterator[bytes]:
    for start in range(0, len(data), step):
        yield data[start : start + step]


def message(subject: str = "Week 46 KPIs") -> EmailMessage:
    found = EmailMessage()
    found["From"] = "Amara Okafor <amara@operator.example>"
    found["To"] = "Noc Desk <noc@cellscribe.example>"
    found["Subject"] = subject
    return found


def test_plain_text_body_names_and_attachments_are_read() -> None:
    found = message()
    found.set_content("Drop rate is up on LON-0042.")
    found.add_attachment(b"cell,kpi\n", maintype="text", subtype="csv", filename="kpis.csv")
    parsed = parse_message(found.as_bytes())
    assert parsed.subject == "Week 46 KPIs"
    assert parsed.from_name == "Amara Okafor"
    assert "Noc Desk" in parsed.names
    assert parsed.body.strip() == "Drop rate is up on LON-0042."
    assert [(item.name, item.data) for item in parsed.attachments] == [("kpis.csv", b"cell,kpi\n")]


def test_html_only_mail_is_reduced_to_text_without_scripts() -> None:
    found = message()
    found.set_content("<p>Hello</p><script>alert(1)</script><div>Cell LON-0042</div>", subtype="html")
    body = parse_message(found.as_bytes()).body
    assert "Hello" in body
    assert "LON-0042" in body
    assert "alert" not in body


def test_the_plain_part_wins_over_the_html_part() -> None:
    found = message()
    found.set_content("plain words")
    found.add_alternative("<p>html words</p>", subtype="html")
    assert parse_message(found.as_bytes()).body.strip() == "plain words"


def test_a_header_with_an_encoded_word_is_decoded() -> None:
    parsed = parse_message(message("Rapport d'été").as_bytes())
    assert parsed.subject == "Rapport d'été"


def test_a_message_with_no_subject_or_from_still_parses() -> None:
    parsed = parse_message(b"Content-Type: text/plain\n\nbody\n")
    assert (parsed.subject, parsed.from_name, parsed.body.strip()) == ("", "", "body")


def test_too_many_parts_is_refused() -> None:
    found = message()
    found.make_mixed()
    for number in range(MAX_PARTS + 1):
        found.add_attachment(b"x", maintype="application", subtype="octet-stream", filename=f"{number}.bin")
    with pytest.raises(MessageLimitError, match="parts"):
        parse_message(found.as_bytes())


def test_too_deep_nesting_is_refused() -> None:
    inner = message()
    inner.set_content("deep")
    for _ in range(MAX_DEPTH + 1):
        outer = EmailMessage()
        outer.make_mixed()
        outer.attach(inner)
        inner = outer
    with pytest.raises(MessageLimitError, match="depth"):
        parse_message(inner.as_bytes())


def test_a_message_over_the_size_or_with_a_huge_header_block_is_refused() -> None:
    with pytest.raises(MessageLimitError, match="size"):
        asyncio.run(read_raw(stream(b"a" * (MAX_BYTES + 1))))
    with pytest.raises(MessageLimitError, match="headers"):
        asyncio.run(read_raw(stream(b"X-Big: " + b"a" * 70_000 + b"\n\nbody")))
    assert asyncio.run(read_raw(stream(b"Subject: ok\n\nbody"))) == b"Subject: ok\n\nbody"


# Unit tests for reading a message within its limits and parsing it.
