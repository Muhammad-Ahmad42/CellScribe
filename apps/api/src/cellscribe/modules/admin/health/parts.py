from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.core.queue import service as queue_service
from cellscribe.core.queue.schemas import JobsSummary
from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.core.zones import local_day
from cellscribe.integrations.model_gateway.settings import load_model_settings
from cellscribe.modules.admin.health.schemas import (
    AiSpend,
    DataHealthTrend,
    HealthDay,
    MissingReason,
    ReportArrival,
)
from cellscribe.modules.ai.calls.repository import workspace_limits
from cellscribe.modules.ai.calls.spend import read_meter
from cellscribe.modules.intake.mailboxes import service as mailbox_service
from cellscribe.modules.intake.mailboxes.schemas import Mailbox
from cellscribe.modules.intake.sources import service as sources_service
from cellscribe.modules.intake.sources.schemas import Source
from cellscribe.modules.normalisation import day_reads

LATE_GRACE_MINUTES = 30
DAYS_SHOWN = 14
SOURCES_READ = 100


@dataclass(frozen=True)
class FailedFile:
    name: str
    load_id: UUID | None
    since: datetime


@dataclass(frozen=True)
class ReportsRead:
    reports: list[ReportArrival]
    failed: list[FailedFile]


def after_grace(usual: str) -> str:
    hour, minute = (int(each) for each in usual.split(":"))
    moment = datetime.combine(datetime(2000, 1, 1).date(), time(hour, minute)) + timedelta(
        minutes=LATE_GRACE_MINUTES
    )
    return moment.strftime("%H:%M")


def minutes_since_usual(usual: str, zone: ZoneInfo, now: datetime) -> int:
    hour, minute = (int(each) for each in usual.split(":"))
    today = now.astimezone(zone).date()
    started = datetime.combine(today, time(hour, minute), tzinfo=zone)
    return max(0, int((now - started).total_seconds() // 60))


def arrival_of(source: Source, zone: ZoneInfo, now: datetime) -> ReportArrival:
    usual = source.usual_arrival
    last = source.last_file.received_at if source.last_file is not None else None
    if usual is None:
        state, late = "no_usual_time", None
    elif source.state == "late":
        state, late = "late", minutes_since_usual(usual, zone, now)
    elif last is not None and local_day(last, zone) == local_day(now, zone):
        state, late = "arrived", None
    else:
        state, late = "expected", None
    return ReportArrival.model_validate(
        {
            "source_id": source.id,
            "source_label": source.name,
            "usual_at": usual,
            "alert_after": None if usual is None else after_grace(usual),
            "last_arrived_at": last,
            "state": state,
            "late_minutes": late,
        }
    )


async def mailbox_read(context: WorkspaceContext) -> Mailbox | None:
    page = await mailbox_service.list_mailboxes(context, None, 1)
    return page.data[0] if page.data else None


async def reports_read(context: WorkspaceContext) -> ReportsRead:
    page = await sources_service.list_sources(context, None, SOURCES_READ)
    async with context.transaction() as session:
        zone = ZoneInfo((await workspace_basics(session)).time_zone)
    now = datetime.now(UTC)
    mailbox_sources = [each for each in page.data if each.kind == "mailbox"]
    failed = [
        FailedFile(each.last_file.name, each.last_file.load_id, each.last_file.received_at)
        for each in page.data
        if each.last_file is not None and each.last_file.state == "failed"
    ]
    return ReportsRead([arrival_of(each, zone, now) for each in mailbox_sources], failed)


async def queue_read(context: WorkspaceContext, registry: JobRegistry) -> JobsSummary:
    return await queue_service.summary(context, registry)


def missing_reason(state: str, score: int | None) -> MissingReason | None:
    if score is not None:
        return None
    if state == "failed":
        return "file_unreadable"
    return "still_checking" if state == "checking" else "not_scored_yet"


async def data_health_read(context: WorkspaceContext) -> DataHealthTrend:
    page = await day_reads.list_loads(context, None, DAYS_SHOWN)
    async with context.transaction() as session:
        threshold = (await workspace_basics(session)).health_threshold
    ordered = sorted(page.data, key=lambda each: each.day)
    days = [
        HealthDay(
            day=each.day,
            score=each.health_score,
            missing_reason=missing_reason(each.state, each.health_score),
        )
        for each in ordered
    ]
    latest = max(page.data, key=lambda each: each.day).id if page.data else None
    return DataHealthTrend(threshold=threshold, latest_load_id=latest, days=days)


async def ai_spend_read(context: WorkspaceContext) -> AiSpend:
    settings = load_model_settings()
    async with context.transaction() as session:
        stored, _ = await workspace_limits(session)
        meter = await read_meter(session, stored or settings.daily_budget, settings.currency)
    return AiSpend(
        day=meter.day,
        spent=float(meter.spent),
        budget=None if meter.budget is None else float(meter.budget),
        currency=meter.currency,
        state=meter.state,
        held_jobs=meter.held_jobs,
        resets_at=meter.resets_at,
    )


# The five health reads, each through its module's own read; none of them is called with more than a context.
