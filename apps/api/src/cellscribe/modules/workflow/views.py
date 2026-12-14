from collections.abc import Mapping
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.workflow import subjects
from cellscribe.modules.workflow.reasons import REASONS, RULES, WHY
from cellscribe.modules.workflow.repository import ApprovalRow
from cellscribe.modules.workflow.rules import People, Standing
from cellscribe.modules.workflow.schemas import Approval, NumberCheckSummary, PersonRef, Target
from cellscribe.modules.workflow.subjects import SubjectInfo

FORMER = "Former member"


def person(names: Mapping[UUID, str], user: UUID | None) -> PersonRef | None:
    if user is None:
        return None
    return PersonRef(id=user, name=names.get(user) or FORMER)


def approver_label(subject_type: str, people: People, names: Mapping[UUID, str]) -> str:
    pool = people.named.get(subject_type, frozenset()) & people.holders(RULES[subject_type].capability)
    shown = sorted(names.get(user) or FORMER for user in pool)
    return ", ".join(shown) if shown else RULES[subject_type].default_label


def reason_label(subject_type: str, code: str | None) -> str | None:
    found = [each.short for each in REASONS.get(subject_type, ()) if each.code == code]
    return found[0] if found else None


def compose(
    row: ApprovalRow, info: SubjectInfo, now: Standing, approver: str, names: Mapping[UUID, str]
) -> Approval:
    check = info.number_check
    summary = None if check is None else NumberCheckSummary(**vars(check))
    return Approval.model_validate(
        {
            "id": row.id,
            "subject_type": row.subject_type,
            "title": info.title,
            "label": info.label,
            "severity": info.severity,
            "number_check": None if summary is None else summary.model_dump(),
            "detail": info.detail,
            "built_at": info.built_at,
            "requested_at": row.requested_at,
            "why": info.why or WHY.get(row.subject_type, "Waits for an approver"),
            "approver_label": approver,
            "allowed_actions": now.allowed,
            "withheld_actions": [each.model_dump() for each in now.withheld],
            "target": Target(
                nav_id=info.target_nav, params={key: str(value) for key, value in info.target_params.items()}
            ).model_dump(),
            "content_hash": row.content_hash,
            "status": row.status,
            "decision": row.decision,
            "decided_by": None if row.decided_by is None else person(names, row.decided_by),
            "decided_at": row.decided_at,
            "reason_label": reason_label(row.subject_type, row.reason_code),
            "sent_at": info.sent_at,
        }
    )


async def describe_rows(session: AsyncSession, rows: list[ApprovalRow]) -> dict[UUID, SubjectInfo]:
    found: dict[UUID, SubjectInfo] = {}
    by_type: dict[str, list[UUID]] = {}
    for row in rows:
        by_type.setdefault(row.subject_type, []).append(row.subject_id)
    for subject_type, ids in by_type.items():
        port = subjects.port_of(subject_type)
        if port is not None:
            found.update(await port.describe(session, ids))
    return found


# One Approval of the contract: the table's row, the owner's description and the caller's standing.
