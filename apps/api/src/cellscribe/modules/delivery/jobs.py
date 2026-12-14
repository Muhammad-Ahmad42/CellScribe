from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery.alerts.jobs import KINDS as ALERT_KINDS
from cellscribe.modules.delivery.lists.jobs import KINDS as LIST_KINDS
from cellscribe.modules.delivery.notifications.handler import notify
from cellscribe.modules.delivery.reports.build import report
from cellscribe.modules.delivery.reports.decision import KINDS as DECISION_KINDS
from cellscribe.modules.delivery.schedules.jobs import KINDS as SCHEDULE_KINDS
from cellscribe.modules.delivery.sending.jobs import send

KINDS: tuple[JobKind, ...] = (
    JobKind("notify", "workspace", notify, "Notify people", timeout_seconds=120),
    JobKind("report", "workspace", report, "Build a report", timeout_seconds=900),
    JobKind("send", "workspace", send, "Send an email", timeout_seconds=120),
    *DECISION_KINDS,
    *LIST_KINDS,
    *SCHEDULE_KINDS,
    *ALERT_KINDS,
)


# Delivery's job kinds: notify, report, send, and those of lists, schedules and alert rules.
