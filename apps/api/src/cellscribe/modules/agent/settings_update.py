from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.etags import IfMatch, require_updated
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.agent import audit, settings
from cellscribe.modules.agent.schemas import AgentSettingsUpdate

EDITABLE = ("kpi_report", "analysis_request")
UPDATE = text(
    "UPDATE agent.setting SET autonomy = coalesce(CAST(:autonomy AS text), autonomy), "
    "confidence_floor = coalesce(CAST(:floor AS smallint), confidence_floor), "
    "inside_domains = coalesce(CAST(:domains AS text[]), inside_domains), "
    "updated_by = core.current_user_id(), updated_at = now(), version = version + 1 "
    "WHERE workspace_id = core.current_workspace() "
    "AND (CAST(:allowed AS integer[]) IS NULL OR version = ANY(CAST(:allowed AS integer[]))) "
    "RETURNING version"
)
RULE = text(
    "UPDATE agent.release_rule SET reviewer_first = :on WHERE workspace_id = core.current_workspace() "
    "AND email_type = :kind"
)


def refusals(change: AgentSettingsUpdate) -> list[FieldError]:
    errors: list[FieldError] = []
    if change.autonomy == "act_with_approval":
        errors.append(FieldError(pointer="/autonomy", detail="This level isn't available yet."))
    if change.kpi_report_list_id is not None:
        errors.append(FieldError(pointer="/kpi_report_list_id", detail="Pick one of the approved lists."))
    for index, each in enumerate(change.release_rules or []):
        if each.email_type not in EDITABLE:
            pointer = f"/release_rules/{index}/reviewer_first"
            errors.append(
                FieldError(pointer=pointer, detail="Reviewer first can't be changed for this type.")
            )
    if change.inside_domains is not None and len(set(change.inside_domains)) != len(change.inside_domains):
        errors.append(FieldError(pointer="/inside_domains", detail="Each domain can be listed once."))
    return errors


async def apply(session: AsyncSession, change: AgentSettingsUpdate, expected: IfMatch) -> None:
    errors = refusals(change)
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    before = await settings.ensure_settings(session)
    values = {
        "autonomy": change.autonomy,
        "floor": change.confidence_floor_pct,
        "domains": change.inside_domains,
        "allowed": expected.allowed(),
    }
    require_updated(len((await session.execute(UPDATE, values)).all()))
    for each in change.release_rules or []:
        await session.execute(RULE, {"on": each.reviewer_first, "kind": each.email_type})
    detail: dict[str, object] = {
        "old": {"autonomy": before.autonomy, "confidence_floor_pct": before.confidence_floor},
        "new": change.model_dump(mode="json", exclude_none=True),
    }
    await audit.record_person(session, "agent.settings_changed", "agent.setting", detail)


# updateAgentSettings' rules: the three refusals as field errors, a version-guarded write and its audit event.
