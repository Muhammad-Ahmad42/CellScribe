from uuid import UUID, uuid4

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Admin, Database

pytestmark = pytest.mark.integration

MAILBOX = "INSERT INTO intake.mailbox (id, workspace_id, address, state) VALUES (%s, %s, %s, %s)"
RESOLVE = "SELECT workspace_id, mailbox_id FROM intake.resolve_mailbox(:address)"
RECORD = "SELECT delivery.record_org_outbound(:org, 'M1', :address, 'Welcome', NULL)"
SOURCE = "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Uploads')"
FILE = (
    "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256) "
    "VALUES (:id, :w, :source, 'day.csv', 10, decode(repeat('cd', 32), 'hex'))"
)


def _organisation(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        return org, seed.workspace(admin, org), seed.workspace(admin, org)


def _source(admin: Admin, workspace: UUID) -> UUID:
    found = uuid7()
    admin.execute(SOURCE, (found, workspace))
    return found


def test_a_receiving_address_resolves_to_its_workspace_only(database: Database) -> None:
    _, home, elsewhere = _organisation(database)
    live, gone = uuid7(), uuid7()
    address = f"kpi-{uuid4().hex[:8]}@in.cellscribe.test"
    with database.admin() as admin:
        admin.execute(MAILBOX, (live, home, address, "connected"))
        admin.execute(MAILBOX, (gone, elsewhere, f"old-{address}", "disconnected"))
    assert run(database, RESOLVE, {"address": f" {address.upper()} "}) == [(home, live)]
    assert run(database, RESOLVE, {"address": f"old-{address}"}) == []
    assert run(database, RESOLVE, {"address": "nobody@in.cellscribe.test"}) == []
    assert refusal(run(database, RESOLVE, {"address": address}, As(login="cs_scheduler"))) == "42501"


def test_an_organisation_email_is_recorded_by_the_platform_for_its_admins(database: Database) -> None:
    org, home, _ = _organisation(database)
    other_org, _, _ = _organisation(database)
    with database.admin() as admin:
        mine, stranger = seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, mine)
        seed.org_admin(admin, other_org, stranger)
    params = {"org": org, "address": " First.Admin@Example.com "}
    assert refusal(run(database, RECORD, params)) == "42501"
    recorded = scalar(database, RECORD, params, As(login="cs_scheduler"))
    assert isinstance(recorded, UUID)
    read = "SELECT address FROM delivery.outbound WHERE id = :id"
    assert run(database, read, {"id": recorded}, As(user=mine)) == [("first.admin@example.com",)]
    assert run(database, read, {"id": recorded}, As(user=stranger)) == []
    assert run(database, read, {"id": recorded}, As(workspace=home)) == []
    blank = {"org": org, "address": " "}
    assert refusal(run(database, RECORD, blank, As(login="cs_scheduler"))) == "CS400"


def test_a_notification_is_read_and_marked_only_by_its_person(database: Database) -> None:
    _, home, _ = _organisation(database)
    with database.admin() as admin:
        owner, colleague = seed.user(admin), seed.user(admin)
        admin.execute(
            "INSERT INTO delivery.notification (id, workspace_id, user_id, kind, resource_type, resource_id) "
            "VALUES (%s, %s, %s, 'alert', 'alert_rule', 'r1')",
            (uuid7(), home, owner),
        )
    count = "SELECT count(*) FROM delivery.notification"
    mark = "UPDATE delivery.notification SET read_at = now()"
    assert scalar(database, count, who=As(workspace=home, user=owner)) == 1
    assert scalar(database, count, who=As(workspace=home, user=colleague)) == 0
    assert scalar(database, count, who=As(workspace=home)) == 0
    assert run(database, mark, who=As(workspace=home, user=colleague)) == 0
    assert run(database, mark, who=As(workspace=home, user=owner)) == 1


def test_an_action_is_never_edited_in_place_only_retired(database: Database) -> None:
    _, home, _ = _organisation(database)
    action = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO ai.action (id, version, workspace_id, cause_code, title) "
            "VALUES (%s, 1, %s, 'transport_loss', 'Check the backhaul')",
            (action, home),
        )
    who = As(workspace=home)
    edit = "UPDATE ai.action SET title = 'Other' WHERE id = :id"
    retire = "UPDATE ai.action SET retired_at = now() WHERE id = :id"
    assert refusal(run(database, edit, {"id": action}, who)) == "42501"
    assert run(database, retire, {"id": action}, who) == 1


def test_a_file_is_received_once_per_workspace(database: Database) -> None:
    _, home, elsewhere = _organisation(database)
    with database.admin() as admin:
        here, there = _source(admin, home), _source(admin, elsewhere)
    first = {"id": uuid7(), "w": home, "source": here}
    assert run(database, FILE, first, As(workspace=home)) == 1
    assert refusal(run(database, FILE, {**first, "id": uuid7()}, As(workspace=home))) == "23505"
    other = {"id": uuid7(), "w": elsewhere, "source": there}
    assert run(database, FILE, other, As(workspace=elsewhere)) == 1


def test_links_never_cross_workspaces(database: Database) -> None:
    _, home, elsewhere = _organisation(database)
    with database.admin() as admin:
        foreign_source = _source(admin, elsewhere)
    params = {"id": uuid7(), "w": home, "source": foreign_source}
    assert refusal(run(database, FILE, params, As(workspace=home))) == "23503"
    started = (
        "INSERT INTO analysis.run (id, workspace_id, kind, day, model_versions, state, started_by_message) "
        "VALUES (:id, :w, 'ad_hoc', current_date, '{}', 'queued', :message)"
    )
    message = {"id": uuid7(), "w": home, "message": uuid4()}
    assert refusal(run(database, started, message, As(workspace=home))) == "23503"


def test_a_list_has_one_waiting_change_at_a_time(database: Database) -> None:
    _, home, _ = _organisation(database)
    listing = uuid7()
    with database.admin() as admin:
        author = seed.user(admin)
        admin.execute(
            "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind) "
            "VALUES (%s, %s, 'NOC', 'internal')",
            (listing, home),
        )
    change = (
        "INSERT INTO delivery.recipient_list_change "
        "(id, workspace_id, list_id, proposed_by, base_version, change, content_hash) "
        "VALUES (:id, :w, :list, :author, 1, '{}', 'sha256:1')"
    )
    params = {"w": home, "list": listing, "author": author}
    assert run(database, change, {**params, "id": uuid7()}, As(workspace=home)) == 1
    assert refusal(run(database, change, {**params, "id": uuid7()}, As(workspace=home))) == "23505"


# Part 2b's own rules: mailbox resolution, organisation email, personal notifications and one-way records.
