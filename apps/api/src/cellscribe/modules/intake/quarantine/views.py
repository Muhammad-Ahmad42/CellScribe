from typing import cast
from uuid import UUID

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.intake.people import person_of
from cellscribe.modules.intake.quarantine.actions import actions_for
from cellscribe.modules.intake.quarantine.checks import build_checks
from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.schemas import (
    HeldAt,
    HoldReason,
    QuarantineAttachment,
    QuarantinedEmail,
    QuarantineItem,
    QuarantineSender,
    Verdict,
)
from cellscribe.modules.intake.untrusted import escape_body, escape_line

NO_ADDRESS = "[no single address]"


def reasons_of(row: HoldRow) -> list[HoldReason]:
    return cast(list[HoldReason], list(dict.fromkeys(row.reason_codes)))


def sender_of(row: HoldRow) -> QuarantineSender:
    address = escape_line(row.from_addr, 320) if row.from_addr else NO_ADDRESS
    name = escape_line(row.from_name, 256) if row.from_name else None
    return QuarantineSender(address=address if len(address) >= 3 else NO_ADDRESS, display_name=name or None)


def subject_of(row: HoldRow) -> str | None:
    return escape_line(row.subject, 998) if row.subject else None


def item_view(row: HoldRow) -> QuarantineItem:
    return QuarantineItem(
        id=row.message_id,
        from_=sender_of(row),
        subject=subject_of(row),
        received_at=row.received_at,
        held_at=cast(HeldAt, row.stage),
        reasons=reasons_of(row),
        attachment_count=row.attachment_count,
    )


def attachment_view(item: AttachmentRow) -> QuarantineAttachment:
    threat = escape_line(item.threat_name, 128) if item.threat_name else None
    return QuarantineAttachment(
        name=escape_line(item.name, 1000) or "[no name]",
        media_type=escape_line(item.media_type, 255),
        size_bytes=item.size_bytes,
        verdict=cast(Verdict, item.verdict or "not_checked"),
        threat_name=threat,
    )


def body_of(row: HoldRow, may_read: bool) -> str | None:
    if not may_read or row.body_removed_at is not None or row.body_masked is None:
        return None
    return escape_body(row.body_masked, 20000)


def detail_view(
    row: HoldRow,
    files: list[AttachmentRow],
    held: frozenset[Capability],
    listed: bool,
    names: dict[UUID, str],
) -> QuarantinedEmail:
    allowed, withheld = actions_for(row, files, held, listed)
    released = row.released_at is not None
    return QuarantinedEmail(
        id=row.message_id,
        from_=sender_of(row),
        subject=subject_of(row),
        received_at=row.received_at,
        held_at=cast(HeldAt, row.stage),
        reasons=reasons_of(row),
        attachment_count=row.attachment_count,
        checks=build_checks(row, files),
        attachments=[attachment_view(item) for item in files],
        body_text=body_of(row, Capability.QUARANTINE_RELEASE in held),
        sender_allowed=listed,
        status="released" if released else "held",
        released_by=person_of(names, row.released_by) if released else None,
        released_at=row.released_at,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# The views of a hold: the list item and the detail, every string from the email escaped on the way out.
