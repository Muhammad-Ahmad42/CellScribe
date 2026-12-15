from collections.abc import Mapping
from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.alerts import repository as rules
from cellscribe.modules.delivery.notifications import resolve_more as more
from cellscribe.modules.delivery.notifications.schemas import Target

Resolved = tuple[dict[str, Any], Target | None, str]
DAY_KINDS = {"data_health_low", "ai_spend_over"}


def _target(nav: str, **params: object) -> Target:
    return Target(nav_id=nav, params={key: str(value) for key, value in params.items()})


async def _report(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    report = await delivery.get_report(session, UUID(str(row["resource_id"])))
    if report is None:
        return None
    target = _target("reports.preview", workspaceId=workspace, reportId=report["id"])
    if row["kind"] == "report_sent":
        params = {"report_kind": report["kind"], "recipient_list_name": report["list_name"] or "No list"}
    else:
        reason = "no_analysis" if report["failure_reason"] == "no_analysis" else "build_error"
        params = {"report_title": report["title"], "reason": reason}
    return params, target, "open"


async def _analysis(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    run_id = UUID(str(row["resource_id"]))
    brief = await analysis.get_run_brief(session, run_id)
    if brief is None:
        return None
    count = len(await analysis.run_issues(session, run_id))
    params = {"day": brief.day.isoformat(), "issue_count": count}
    return params, _target("analyses.results", workspaceId=workspace, runId=run_id), "open"


async def _alert(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    rule_id, _, day = str(row["resource_id"]).partition(":")
    rule = await rules.get(session, UUID(rule_id))
    kpi = None if rule is None else (await catalogue_names.kpis(session)).get(rule["slot"])
    group = None if rule is None else await catalogue_names.group_name(session, rule["group_id"])
    if rule is None or kpi is None or group is None:
        return None
    runs = [
        each for each in await analysis.day_runs(session, date.fromisoformat(day)) if each.state == "done"
    ]
    target = _target("analyses.results", workspaceId=workspace, runId=runs[0].run_id) if runs else None
    params = {
        "group_name": group,
        "kpi_name": kpi.name,
        "direction": rule["operator"],
        "limit": rule["threshold"],
        "unit": kpi.unit,
    }
    return params, target, "open" if target else "gone"


def _service(row: Mapping[str, Any], workspace: UUID) -> Resolved:
    kind = str(row["resource_type"])
    params: dict[str, Any] = {"alert_kind": kind}
    tail = str(row["resource_id"])
    if kind in DAY_KINDS:
        params["day"] = tail
    elif kind == "report_late":
        params["day"] = tail.rpartition(":")[2]
    return params, _target("settings.serviceHealth", workspaceId=workspace), "open"


def _chain(row: Mapping[str, Any], workspace: UUID) -> Resolved:
    params = {"broken_at_seq": max(int(row["resource_id"]), 1)}
    return params, _target("settings.auditLog", workspaceId=workspace), "open"


async def resolve(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    kind = row["kind"]
    if kind in ("report_sent", "report_not_built"):
        return await _report(session, row, workspace)
    if kind == "analysis_finished":
        return await _analysis(session, row, workspace)
    if kind == "alert":
        return await _alert(session, row, workspace)
    if kind == "service_alert":
        return _service(row, workspace)
    return await _others(session, row, workspace)


async def _others(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    kind = row["kind"]
    if kind == "approval_requested":
        return await more.approval(session, row, workspace)
    if kind == "admin_assigned":
        return await more.admin_assigned(session, row, workspace)
    if kind == "hand_over":
        return more.hand_over(row, workspace)
    if kind == "reply_send_failed":
        return more.send_failed(row, workspace)
    return _chain(row, workspace) if kind == "audit_chain_broken" else None


# One resolver per notification kind: the line's params, the target and whether the item is still open.
