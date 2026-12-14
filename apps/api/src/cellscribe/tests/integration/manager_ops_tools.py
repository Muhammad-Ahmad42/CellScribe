from datetime import UTC, datetime, timedelta
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.agent_tools import add_message
from cellscribe.tests.integration.harness import Admin

REPORT = (
    "INSERT INTO delivery.report (id, workspace_id, kind, title, period_start, period_end, status, "
    "schedule_id, created_at, sent_at, failure_stage, failed_at) "
    "VALUES (%s, %s, 'daily', %s, current_date - 1, current_date - 1, %s, %s, %s, %s, %s, %s)"
)


def a_day_ago() -> datetime:
    return datetime.now(UTC) - timedelta(days=1)


def add_email(admin: Admin, workspace: UUID, email_type: str, reply: str | None = None) -> None:
    message, thread = add_message(admin, workspace)
    admin.execute("UPDATE intake.mail_message SET received_at = %s WHERE id = %s", (a_day_ago(), message))
    admin.execute("UPDATE intake.mail_thread SET email_type = %s WHERE id = %s", (email_type, thread))
    if reply is None:
        return
    run = uuid7()
    admin.execute(
        "INSERT INTO agent.agent_run (id, workspace_id, message_id, thread_id, state, autonomy, versions, "
        "finished_at) VALUES (%s, %s, %s, %s, 'closed', 'advise', '{}', now())",
        (run, workspace, message, thread),
    )
    admin.execute(
        "INSERT INTO agent.reply (id, workspace_id, run_id, message_id, kind, state, release, sent_at) "
        "VALUES (%s, %s, %s, %s, 'reply', 'sent', %s, %s)",
        (uuid7(), workspace, run, message, reply, a_day_ago()),
    )


def add_schedule(admin: Admin, workspace: UUID) -> UUID:
    listing, schedule = uuid7(), uuid7()
    admin.execute(
        "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status) "
        "VALUES (%s, %s, 'Team', 'internal', 'approved')",
        (listing, workspace),
    )
    admin.execute(
        "INSERT INTO delivery.schedule (id, workspace_id, name, cadence, at_local, recipient_list_id, "
        "formats) VALUES (%s, %s, 'Daily', 'daily', '07:00', %s, ARRAY['xlsx'])",
        (schedule, workspace, listing),
    )
    return schedule


def add_report(
    admin: Admin, workspace: UUID, schedule: UUID, title: str, sent_after: timedelta | None
) -> None:
    due = a_day_ago()
    status = "failed" if sent_after is None else "sent"
    sent = None if sent_after is None else due + sent_after
    stage, failed_at = ("build", datetime.now(UTC)) if sent_after is None else (None, None)
    admin.execute(REPORT, (uuid7(), workspace, title, status, schedule, due, sent, stage, failed_at))


# Helpers for H3's tests: emails with their type and reply, and a schedule with reports sent or not.
