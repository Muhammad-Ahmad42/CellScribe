import re
from collections.abc import Mapping
from typing import Any, cast
from uuid import NAMESPACE_URL, UUID, uuid5

from cellscribe.core.text.escaping import escape_line
from cellscribe.modules.workflow.audit.catalogue import kind_of, label_of
from cellscribe.modules.workflow.audit.schemas import Actor, AuditEntry, AuditTarget, DetailRow, Kind
from cellscribe.modules.workflow.schemas import Target

UUID_TEXT = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
MAX_CELL = 200


def entry_id(workspace: UUID, seq: int) -> UUID:
    return uuid5(NAMESPACE_URL, f"cellscribe:audit:{workspace}:{seq}")


def supported(row: Mapping[Any, Any]) -> bool:
    detail = row["detail"]
    return isinstance(detail, dict) and "support_grant_id" in detail


def actor_of(row: Mapping[Any, Any], names: Mapping[UUID, tuple[str, bool]]) -> Actor:
    raw = str(row["actor"])
    if raw == "system":
        return Actor(kind="system", id=None, label="CellScribe", team_label=None)
    if raw == "agent" or raw.startswith("agent:"):
        tail = raw.partition(":")[2]
        return Actor(
            kind="agent",
            id=UUID(tail) if UUID_TEXT.fullmatch(tail) else None,
            label="Email agent",
            team_label=None,
        )
    if not UUID_TEXT.fullmatch(raw):
        return Actor(kind="system", id=None, label="CellScribe", team_label=None)
    user = UUID(raw)
    name, is_support = names.get(user, ("Former member", False))
    if is_support or supported(row):
        return Actor(kind="support", id=user, label=name, team_label="CellScribe support")
    return Actor(kind="person", id=user, label=name, team_label=None)


def target_of(workspace: UUID, raw: str) -> AuditTarget | None:
    if not raw:
        return None
    head, _, tail = raw.partition(":")
    nav = None
    if head == "issue" and UUID_TEXT.fullmatch(tail):
        nav = Target(nav_id="worklist.issue", params={"workspaceId": str(workspace), "issueId": tail})
    return AuditTarget(label=escape_line(raw, MAX_CELL), nav=nav)


def entry_of(workspace: UUID, row: Mapping[Any, Any], names: Mapping[UUID, tuple[str, bool]]) -> AuditEntry:
    return AuditEntry(
        id=entry_id(workspace, int(row["seq"])),
        at=row["at"],
        label=label_of(str(row["action"])),
        seq=int(row["seq"]),
        actor=actor_of(row, names),
        kind=cast(Kind, kind_of(str(row["action"]), supported(row))),
        target=target_of(workspace, str(row["target"])),
    )


def detail_rows(detail: object) -> list[DetailRow]:
    if not isinstance(detail, dict):
        return []
    rows: list[DetailRow] = []
    for key, value in detail.items():
        if isinstance(value, dict | list):
            shown = ", ".join(str(each) for each in value) if isinstance(value, list) else "{…}"
        else:
            shown = "" if value is None else str(value)
        rows.append(
            DetailRow(
                label=str(key).replace("_", " ").capitalize(),
                value=escape_line(shown, MAX_CELL),
                format="number" if isinstance(value, int) and not isinstance(value, bool) else "text",
            )
        )
    return rows


# Audit rows as contract entries: the derived ID, label, actor, target and detail rows.
