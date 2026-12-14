from datetime import datetime, timedelta
from typing import Literal, cast

from cellscribe.modules.field.web.change_reads import BaselineRow, ChangeRow, VerificationRow
from cellscribe.modules.field.web.schemas_visit import VisitChangeDetail

FORMER_MEMBER = "Former member"
Status = Literal["planned", "done", "cancelled"]


def verdict_of(
    change: ChangeRow, verification: VerificationRow | None, ends: datetime | None, now: datetime
) -> dict[str, object]:
    if verification is not None:
        state, decided = verification.verdict, verification.decided_at.isoformat()
    else:
        state = "checking" if ends is not None and now >= ends else "waiting_for_window"
        decided = None
    return {
        "state": state,
        "decided_at": decided,
        "target": None,
        "guards": None,
        "field_joined": False,
        "field_result": None,
    }


def baseline_of(baseline: BaselineRow | None) -> dict[str, object] | None:
    if baseline is None:
        return None
    return {
        "recorded_at": baseline.recorded_at.isoformat(),
        "ended_at": baseline.ended_at.isoformat(),
        "by_name": baseline.by_name or FORMER_MEMBER,
        "point_count": max(baseline.point_count, 1),
        "phone": {"model": baseline.phone_model, "os": baseline.os},
        "server": baseline.server,
    }


def change_detail(
    change: ChangeRow, verification: VerificationRow | None, baseline: BaselineRow | None, now: datetime
) -> VisitChangeDetail:
    ends = None if change.done_at is None else change.done_at + timedelta(days=change.window_days)
    return VisitChangeDetail(
        id=change.id,
        summary=change.summary,
        ticket_ref=change.ticket_ref,
        status=cast(Status, change.status),
        planned_at=change.planned_at,
        done_at=change.done_at,
        after_window_end=ends,
        window_days=change.window_days,
        phase="validation" if change.status == "done" else "baseline",
        baseline=baseline_of(baseline),
        verdict=verdict_of(change, verification, ends, now),
    )


# The visit's change card: the change, its baseline session and the verdict state, with no figures.
