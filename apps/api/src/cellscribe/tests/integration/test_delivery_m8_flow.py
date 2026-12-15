import asyncio
import json
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.modules.ai.jobs import KINDS as AI_KINDS
from cellscribe.modules.delivery.jobs import KINDS as DELIVERY_KINDS
from cellscribe.modules.workflow.jobs import KINDS as WORKFLOW_KINDS
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import Desk, new_desk
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.delivery_tools import services
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import SCHEDULER, work_once
from cellscribe.tests.integration.sources_tools import KEY, headers_for

pytestmark = pytest.mark.integration
NOTIFY = "SELECT core.enqueue_job('notify', CAST(:p AS jsonb), :d, NULL)"
OUTBOUND = "SELECT address, state FROM delivery.outbound WHERE workspace_id = %s AND template = 'M8'"
DUE = "UPDATE core.job SET run_after = now() WHERE kind = 'send' AND workspace_id = %s AND done_at IS NULL"
KINDS = "SELECT user_id, kind FROM delivery.notification WHERE workspace_id = %s"


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in (*WORKFLOW_KINDS, *AI_KINDS, *DELIVERY_KINDS):
        if kind.scope == "workspace":
            found.register(kind)
    return found


async def _drain(database: Database, given: dict[str, object]) -> None:
    for _ in range(80):
        if not await work_once(database, registry(), services=given):
            return


def drain(database: Database, tmp: Path, sender: FakeSender) -> None:
    asyncio.run(_drain(database, dict(services(tmp, sender))))


def make_due(database: Database, desk: Desk) -> None:
    with database.admin() as admin:
        admin.execute(DUE, (desk.scene.workspace,))


def address_of(database: Database, user: UUID) -> str:
    return str(one(database, "SELECT email FROM core.app_user WHERE id = %s", (user,))[0][0]).lower()


def test_m8_goes_once_to_each_approver_in_one_digest_after_the_window(
    database: Database, tmp_path: Path
) -> None:
    desk = new_desk(database)
    sender = FakeSender()
    drain(database, tmp_path, sender)
    rows = one(database, OUTBOUND, (desk.scene.workspace,))
    assert (address_of(database, desk.manager_id), "queued") in rows
    assert sender.sent == []
    make_due(database, desk)
    drain(database, tmp_path, sender)
    mine = [each for each in sender.sent if each.to == address_of(database, desk.manager_id)]
    assert len(mine) == 1
    assert "wait for your approval" in mine[0].subject
    assert f"/w/{desk.scene.workspace}/approvals" in mine[0].text
    kinds = one(database, KINDS, (desk.scene.workspace,))
    assert (desk.manager_id, "approval_requested") in kinds


def test_m8_respects_a_person_who_turned_it_off_but_keeps_the_bell_item(
    database: Database, tmp_path: Path
) -> None:
    desk = new_desk(database)
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO delivery.notification_preference "
            "(workspace_id, user_id, event_kind, channel, enabled) "
            "VALUES (%s, %s, 'approval_requested', 'email', false)",
            (desk.scene.workspace, desk.manager_id),
        )
    sender = FakeSender()
    drain(database, tmp_path, sender)
    make_due(database, desk)
    drain(database, tmp_path, sender)
    assert address_of(database, desk.manager_id) not in [each.to for each in sender.sent]
    assert (desk.manager_id, "approval_requested") in one(database, KINDS, (desk.scene.workspace,))


def test_m8_reminds_once_and_only_those_who_got_the_first_email(database: Database, tmp_path: Path) -> None:
    desk = new_desk(database)
    sender = FakeSender()
    drain(database, tmp_path, sender)
    make_due(database, desk)
    drain(database, tmp_path, sender)
    first = len(sender.sent)
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET remind_at = now() - interval '1 minute' WHERE workspace_id = %s",
            (desk.scene.workspace,),
        )
    scalar(database, "SELECT core.enqueue_due_approval_sweeps()", {}, SCHEDULER)
    drain(database, tmp_path, sender)
    make_due(database, desk)
    drain(database, tmp_path, sender)
    later = sender.sent[first:]
    assert later
    assert all(each.subject.startswith("Reminder:") for each in later)
    assert {each.to for each in later} <= {each.to for each in sender.sent[:first]}
    scalar(database, "SELECT core.enqueue_due_approval_sweeps()", {}, SCHEDULER)
    drain(database, tmp_path, sender)
    make_due(database, desk)
    drain(database, tmp_path, sender)
    assert len(sender.sent) == first + len(later)


def test_m8_is_not_sent_for_an_approval_decided_before_the_window_ends(
    database: Database, tmp_path: Path
) -> None:
    desk = new_desk(database)
    sender = FakeSender()
    drain(database, tmp_path, sender)
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET status = 'expired', decided_at = now() WHERE workspace_id = %s",
            (desk.scene.workspace,),
        )
    make_due(database, desk)
    drain(database, tmp_path, sender)
    assert sender.sent == []
    states = {state for _, state in one(database, OUTBOUND, (desk.scene.workspace,))}
    assert states <= {"failed"}


def test_the_bell_lists_the_approval_with_its_page_and_other_kinds_reach_their_people(
    database: Database, tmp_path: Path
) -> None:
    desk = new_desk(database)
    admin_headers, admin_id = headers_for(database, desk.scene.workspace, "workspace_admin")
    as_workspace = As(workspace=desk.scene.workspace)
    for payload, key in (
        (json.dumps({"kind": "admin_assigned", "user_id": str(admin_id)}), "n1"),
        ('{"event": "hand_over", "email_id": "e-1", "email_type": "alarm_notice"}', "n2"),
    ):
        scalar(database, NOTIFY, {"p": payload, "d": key}, as_workspace)
    drain(database, tmp_path, FakeSender())
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        base = f"/v1/workspaces/{desk.scene.workspace}/notifications"
        mine = client.get(base, headers=desk.manager).json()["data"]
        theirs = client.get(base, headers=admin_headers).json()["data"]
    approvals = [each for each in mine if each["kind"] == "approval_requested"]
    assert approvals
    assert approvals[0]["target"]["nav_id"] == "worklist.issue"
    assert approvals[0]["subject_state"] == "open"
    assert {"admin_assigned", "hand_over"} <= {each["kind"] for each in theirs}
    assigned = next(each for each in theirs if each["kind"] == "admin_assigned")
    assert assigned["params"]["workspace_name"]


# M8 and the other notification kinds end to end: window, preferences, reminder once, decided items, the bell.
