from collections import Counter

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from cellscribe.modules.delivery.lists.changes import SUBJECT, digest
from cellscribe.seed import statements
from cellscribe.seed.clock import Shift
from cellscribe.seed.records import RecipientList, SeedData

Connection = psycopg.Connection[tuple[object, ...]]
DELIVERY_COUNTED = ("recipient_lists", "mailboxes")
LIST = sql.SQL(
    "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status, created_by, "
    "created_at, version) VALUES (%s, %s, %s, 'internal', 'approved', %s, %s, 2) ON CONFLICT DO NOTHING"
)
MEMBER = sql.SQL(
    "INSERT INTO delivery.recipient_list_member (list_id, workspace_id, address, name, added_at) "
    "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
CHANGE = sql.SQL(
    "INSERT INTO delivery.recipient_list_change (id, workspace_id, list_id, proposed_by, base_version, "
    "change, content_hash, state, requested_at, closed_at) "
    "VALUES (%s, %s, %s, %s, 1, %s, %s, 'applied', %s, %s) ON CONFLICT DO NOTHING"
)
APPROVAL = sql.SQL(
    "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, status, content_hash, "
    "requested_by, requested_at, decided_by, decision, decided_at) "
    "VALUES (%s, %s, %s, %s, 'decided', %s, %s, %s, %s, 'approved', %s) ON CONFLICT DO NOTHING"
)
RULE = sql.SQL(
    "INSERT INTO agent.release_rule (workspace_id, email_type, rule, recipient_list_id) "
    "VALUES (%s, 'kpi_report', 'send', %s) ON CONFLICT (workspace_id, email_type) DO UPDATE "
    "SET recipient_list_id = EXCLUDED.recipient_list_id "
    "WHERE agent.release_rule.recipient_list_id IS NULL"
)
MAILBOX = sql.SQL(
    "INSERT INTO intake.mailbox (id, workspace_id, kind, address, state, state_since, created_at) "
    "VALUES (%s, %s, 'routing', %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)


def write_list(connection: Connection, each: RecipientList, shift: Shift) -> bool:
    made, decided = shift.at(each.created_at), shift.at(each.decided_at)
    placed = (each.id, each.workspace, each.name, each.created_by, made)
    if connection.execute(LIST, placed).rowcount < 1:
        return False
    for member in each.members:
        values = (each.id, each.workspace, member.address, member.name, shift.at(member.added_at))
        connection.execute(MEMBER, values)
    body = {
        "rename": None,
        "adds": [{"address": m.address, "name": m.name} for m in each.members],
        "removes": [],
    }
    key = digest(each.id, 1, body)
    asked = (each.change_id, each.workspace, each.id, each.created_by, Jsonb(body), key, made, decided)
    connection.execute(CHANGE, asked)
    ruled = (each.approval_id, each.workspace, SUBJECT, each.change_id, key, each.created_by, made)
    connection.execute(APPROVAL, (*ruled, each.approved_by, decided))
    connection.execute(RULE, (each.workspace, each.id))
    return True


def record_list(connection: Connection, each: RecipientList) -> None:
    detail = {"subject_type": SUBJECT, "subject_id": str(each.change_id)}
    target = f"delivery.recipient_list:{each.id}"
    done = {"outcome": "approved", "decided_by": str(each.approved_by), **detail}
    for action, what, info in (
        ("recipient_list.created", target, {"adds": len(each.members)}),
        ("approval.requested", f"approval:{each.approval_id}", detail),
        ("approval.decided", f"approval:{each.approval_id}", done),
        ("recipient_list.changed", target, {"change": str(each.change_id)}),
    ):
        connection.execute(statements.EVENT, (each.workspace, action, what, Jsonb(info)))


def write_delivery(connection: Connection, data: SeedData, shift: Shift, counts: Counter[str]) -> None:
    for each in data.recipient_lists:
        if write_list(connection, each, shift):
            counts["recipient_lists"] += 1
            record_list(connection, each)
    for box in data.mailboxes:
        values = (
            box.id,
            box.workspace,
            box.address,
            box.state,
            shift.at(box.state_since),
            shift.at(box.state_since),
        )
        counts["mailboxes"] += max(connection.execute(MAILBOX, values).rowcount, 0)


# The seed's delivery rows: an approved list with its change and approval, and a mailbox, per workspace.
