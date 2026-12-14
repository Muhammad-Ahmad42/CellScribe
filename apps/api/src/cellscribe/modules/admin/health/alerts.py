from datetime import UTC, datetime, timedelta

from cellscribe.core.composed_parts import Part
from cellscribe.core.queue.schemas import JobsSummary
from cellscribe.modules.admin.health.parts import ReportsRead
from cellscribe.modules.admin.health.schemas import (
    AiSpend,
    AlertKind,
    AlertParams,
    DataHealthTrend,
    HealthAlert,
)
from cellscribe.modules.intake.mailboxes.schemas import Mailbox

WAIT_ALERT_MINUTES = 10


def mailbox_alerts(mailbox: Mailbox | None) -> list[HealthAlert]:
    if mailbox is None or mailbox.state != "disconnected":
        return []
    return [
        HealthAlert(
            kind="mailbox_disconnected", severity="critical", since=mailbox.state_since, params=AlertParams()
        )
    ]


def report_alerts(read: ReportsRead) -> list[HealthAlert]:
    found = [
        HealthAlert(
            kind="report_late",
            severity="warning",
            since=each.last_arrived_at or datetime.now(UTC),
            params=AlertParams(
                late_minutes=each.late_minutes, usual_at=each.usual_at, last_arrived_at=each.last_arrived_at
            ),
        )
        for each in read.reports
        if each.state == "late"
    ]
    failed = [
        HealthAlert(
            kind="parse_failed",
            severity="warning",
            since=each.since,
            params=AlertParams(file_name=each.name, load_id=each.load_id),
        )
        for each in read.failed
    ]
    return [*found, *failed]


def health_alerts(trend: DataHealthTrend) -> list[HealthAlert]:
    scored = [each for each in trend.days if each.score is not None]
    if not scored or scored[-1].score is None or scored[-1].score >= trend.threshold:
        return []
    last = scored[-1]
    params = AlertParams(day=last.day, score=last.score, threshold=trend.threshold)
    return [HealthAlert(kind="data_health_low", severity="warning", since=datetime.now(UTC), params=params)]


def spend_alerts(spend: AiSpend) -> list[HealthAlert]:
    if spend.state not in ("over", "stopped") or spend.budget is None:
        return []
    kind: AlertKind = "ai_spend_stopped" if spend.state == "stopped" else "ai_spend_over"
    params = AlertParams(
        spent=spend.spent, budget=spend.budget, currency=spend.currency, resets_at=spend.resets_at
    )
    return [
        HealthAlert(
            kind=kind,
            severity="critical" if spend.state == "stopped" else "warning",
            since=datetime.now(UTC),
            params=params,
        )
    ]


def queue_alerts(queue: JobsSummary) -> list[HealthAlert]:
    oldest = queue.oldest_waiting_at
    if oldest is None or datetime.now(UTC) - oldest < timedelta(minutes=WAIT_ALERT_MINUTES):
        return []
    params = AlertParams(job_count=max(queue.waiting, 1), oldest_waiting_at=oldest)
    return [HealthAlert(kind="jobs_waiting", severity="warning", since=oldest, params=params)]


def all_alerts(
    mailbox: Part[Mailbox | None],
    reports: Part[ReportsRead],
    queue: Part[JobsSummary],
    data_health: Part[DataHealthTrend],
    spend: Part[AiSpend],
) -> list[HealthAlert]:
    found: list[HealthAlert] = []
    found += mailbox_alerts(mailbox.value)
    found += report_alerts(reports.value) if reports.value is not None else []
    found += queue_alerts(queue.value) if queue.value is not None else []
    found += health_alerts(data_health.value) if data_health.value is not None else []
    found += spend_alerts(spend.value) if spend.value is not None else []
    return found


# The active alerts, each worked out from the part that carries its figures.
