from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import workspace_capabilities
from cellscribe.core.authz.roles import Role, role_text
from cellscribe.core.etags import IfMatch, require_match
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.workflow import records
from cellscribe.modules.workflow import repository as approvals
from cellscribe.modules.workflow.approvers import repository
from cellscribe.modules.workflow.approvers.schemas import (
    ApproverGroup,
    Approvers,
    ApproversUpdate,
    Candidate,
    Candidates,
)
from cellscribe.modules.workflow.lists import enabled
from cellscribe.modules.workflow.reasons import RULES
from cellscribe.modules.workflow.schemas import PersonRef
from cellscribe.modules.workflow.views import FORMER
from cellscribe.modules.workflow.withheld import missing_capability

ROTA = "complaint_assignee"


def who(names: dict[UUID, str], user: UUID) -> PersonRef:
    return PersonRef(id=user, name=names.get(user) or FORMER)


async def read_form(session: AsyncSession, context: WorkspaceContext) -> Approvers:
    names, rows = await approvals.names(session), await repository.user_rows(session)
    groups = [
        ApproverGroup.model_validate(
            {
                "subject_type": name,
                "label": rule.label,
                "default_label": rule.default_label,
                "people": [who(names, user) for user in rows.get(name, [])],
                "editable": rule.editable,
            }
        )
        for name, rule in RULES.items()
        if enabled(context, name)
    ]
    can = Capability.APPROVERS_MANAGE in context.capabilities
    return Approvers.model_validate(
        {
            "groups": [each.model_dump() for each in groups],
            "complaint_assignees": [who(names, user) for user in await repository.rota(session)],
            "version": await repository.version_of(session),
            "allowed_actions": ["edit"] if can else [],
            "withheld_actions": []
            if can
            else [missing_capability("edit", Capability.APPROVERS_MANAGE).model_dump()],
        }
    )


def holders(roles: dict[UUID, Role], capability: Capability) -> set[UUID]:
    return {user for user, role in roles.items() if capability in workspace_capabilities(role)}


def check_update(body: ApproversUpdate, roles: dict[UUID, Role], context: WorkspaceContext) -> None:
    errors: list[FieldError] = []
    for i, row in enumerate(body.rows):
        rule = RULES.get(row.subject_type)
        if rule is None or not rule.editable or not enabled(context, row.subject_type):
            errors.append(
                FieldError(pointer=f"/rows/{i}", detail="This type's approvers are not edited here.")
            )
            continue
        able = holders(roles, rule.capability)
        errors += [
            FieldError(pointer=f"/rows/{i}/user_ids/{j}", detail="This person cannot decide this type.")
            for j, user in enumerate(row.user_ids)
            if user not in able
        ]
    for j, user in enumerate(body.complaint_assignees):
        if roles.get(user) is not Role.CARE_AGENT:
            errors.append(
                FieldError(
                    pointer=f"/complaint_assignees/{j}", detail="Only a care agent can take complaints."
                )
            )
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


async def replace_form(
    session: AsyncSession, context: WorkspaceContext, body: ApproversUpdate, expected: IfMatch
) -> Approvers:
    present = await repository.stored(session)
    version = await repository.version_of(session, lock=True)
    require_match(expected, version)
    roles = {user: Role(role) for user, role in (await approvals.roles(session)).items()}
    check_update(body, roles, context)
    rows: dict[str, list[UUID]] = {row.subject_type: list(row.user_ids) for row in body.rows}
    before = {k: v for k, v in (await repository.user_rows(session)).items() if k in rows}
    rota_before = await repository.rota(session)
    await repository.replace_assignments(session, rows)
    await repository.replace_rota(session, list(body.complaint_assignees))
    await repository.bump(session, present, version + 1, context.user_id)
    detail = {
        "old": {k: [str(u) for u in v] for k, v in before.items()},
        "new": {k: [str(u) for u in v] for k, v in rows.items()},
        "old_rota": [str(u) for u in rota_before],
        "new_rota": [str(u) for u in body.complaint_assignees],
    }
    await records.write_audit(session, "approvers.changed", f"workspace:{context.workspace_id}", detail)
    return await read_form(session, context)


async def candidates(session: AsyncSession, subject_type: str) -> Candidates:
    roles = {user: Role(role) for user, role in (await approvals.roles(session)).items()}
    names = await approvals.names(session)
    if subject_type == ROTA:
        able = {user for user, role in roles.items() if role is Role.CARE_AGENT}
    else:
        able = holders(roles, RULES[subject_type].capability)
    found = [
        Candidate(user_id=user, name=names.get(user) or FORMER, role_label=role_text(roles[user]))
        for user in sorted(able, key=lambda each: names.get(each) or FORMER)
    ]
    return Candidates(data=found)


# The approvers' rules: read the form, check and replace it under one version, and who may be named.
