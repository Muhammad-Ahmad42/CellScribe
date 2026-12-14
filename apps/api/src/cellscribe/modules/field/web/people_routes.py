from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName
from cellscribe.modules.field.web import visit_repository
from cellscribe.modules.field.web.schemas_common import MemberList, PersonRef, TestPlan, TestPlanList

router = APIRouter(tags=["field"])
MembersReader = Annotated[WorkspaceContext, Depends(require(Capability.MEMBERS_READ, release=FlagName.FIELD))]
PlansReader = Annotated[WorkspaceContext, Depends(require(Capability.VISITS_READ, release=FlagName.FIELD))]
MAX_PEOPLE = 200


@router.get(
    "/members",
    operation_id="listMembers",
    response_model=MemberList,
    summary="List the workspace's field engineers (V1)",
    description="The people who hold the field engineer role, by name, up to 200. Needs members.read.",
)
async def list_members(
    context: MembersReader,
    role: Annotated[Literal["field_engineer"], Query(description="The role whose holders are listed.")],
) -> MemberList:
    async with context.transaction() as session:
        found = await visit_repository.field_engineers(session)
    people = [PersonRef(id=person, name=name or "Unnamed") for person, name in found[:MAX_PEOPLE]]
    return MemberList(data=people, truncated=len(found) > MAX_PEOPLE)


@router.get(
    "/test-plans",
    operation_id="listTestPlans",
    response_model=TestPlanList,
    summary="List the workspace's test plans (V1)",
    description="The saved test scripts a visit may run, by name. Needs visits.read; flag field.",
)
async def list_test_plans(context: PlansReader) -> TestPlanList:
    async with context.transaction() as session:
        found = await visit_repository.plans(session)
    return TestPlanList(data=[TestPlan(id=plan, name=name) for plan, name in found])


# The people and plan choices behind K13's form: the field engineers and the test plans.
