from datetime import UTC, datetime
from uuid import uuid4

from cellscribe.modules.intake.gate.jobs import _notes
from cellscribe.modules.intake.gate.store import MessageRow
from cellscribe.modules.intake.hook.parse import parse_headers

RAW = (
    b"From: ops@operator.example\r\n"
    b"Reply-To: attacker@evil.example\r\n"
    b"Auto-Submitted: auto-replied\r\n"
    b"Message-ID: <a@operator.example>\r\n"
    b"Subject: Report\r\n\r\n"
)


def _row() -> MessageRow:
    parsed = parse_headers(RAW)
    return MessageRow(
        id=uuid4(),
        thread_id=uuid4(),
        mailbox_id=uuid4(),
        from_addr=parsed.from_addr,
        received_at=datetime.now(UTC),
        auth={},
        headers=dict(parsed.headers),
        raw_key="k",
        gate=None,
    )


def test_security51_notes_see_reply_to_and_auto_submitted_from_the_hook_headers() -> None:
    notes = _notes(_row())
    assert notes["reply_to_differs"] is True
    assert notes["auto_submitted"] is True


# Proves the gate reads the header names the hook really stores.
