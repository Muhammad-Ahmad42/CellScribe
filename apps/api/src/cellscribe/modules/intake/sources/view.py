from datetime import datetime, time
from typing import cast
from uuid import UUID
from zoneinfo import ZoneInfo

from cellscribe.modules.intake.mailboxes.schemas import Mailbox, MailboxKind, MailboxState
from cellscribe.modules.intake.people import person_named
from cellscribe.modules.intake.sources.actions import actions_for
from cellscribe.modules.intake.sources.last_test import parse_last_test
from cellscribe.modules.intake.sources.schemas import Source, SourceKind, SourceLastFile
from cellscribe.modules.intake.sources.state import Facts, last_file_state, source_state
from cellscribe.modules.intake.texts import FAILURE_TEXT, failure_text

Row = dict[str, object]


def last_file(row: Row) -> SourceLastFile | None:
    if row["file_id"] is None:
        return None
    state = last_file_state(str(row["file_state"]), cast(int | None, row["columns_unmapped"]))
    code = row["failure_code"]
    reason = None
    if state == "failed" and isinstance(code, str) and code in FAILURE_TEXT:
        trace = cast(str | None, row["failure_trace"])
        rows = cast(int | None, row["rows_rejected"])
        reason = failure_text(code, rows, trace)
    scored = state in ("loaded", "partial")
    return SourceLastFile(
        file_id=cast(UUID, row["file_id"]),
        name=str(row["file_name"]),
        received_at=cast(datetime, row["file_received_at"]),
        uploaded_by=person_named(row["uploaded_by"], row["uploaded_by_name"]),
        load_id=cast(UUID | None, row["load_id"]),
        state=state,
        health_score=cast(int | None, row["health_score"]) if scored else None,
        reason=reason,
    )


def mailbox(row: Row) -> Mailbox | None:
    if row["mailbox_id"] is None:
        return None
    return Mailbox(
        id=cast(UUID, row["mailbox_id"]),
        address=str(row["address"]),
        kind=cast(MailboxKind, row["mailbox_kind"]),
        state=cast(MailboxState, row["mailbox_state"]),
        state_since=cast(datetime, row["state_since"]),
        last_received_at=cast(datetime | None, row["last_received_at"]),
    )


def source_view(row: Row, now: datetime, zone: str, can_manage: bool) -> Source:
    shown = last_file(row)
    paused = row["paused_at"] is not None
    kind = cast(SourceKind, row["kind"])
    arrival = cast(time | None, row["usual_arrival"])
    facts = Facts(
        kind=kind,
        paused=paused,
        mailbox_state=cast(str | None, row["mailbox_state"]),
        usual_arrival=arrival,
        last_state=None if shown is None else shown.state,
        last_received_at=None if shown is None else shown.received_at,
    )
    allowed, withheld = actions_for(kind, paused, shown is not None, can_manage)
    return Source(
        id=cast(UUID, row["id"]),
        kind=kind,
        name=str(row["name"]),
        state=source_state(facts, now, ZoneInfo(zone)),
        paused_at=cast(datetime | None, row["paused_at"]),
        paused_by=person_named(row["paused_by"], row["paused_by_name"]),
        usual_arrival=None if arrival is None else arrival.strftime("%H:%M"),
        last_file=shown,
        last_test=parse_last_test(row["last_test"]),
        mailbox=mailbox(row),
        version=cast(int, row["version"]),
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# Turns a source row with its joins into the contract's Source, with its state and actions worked out now.
