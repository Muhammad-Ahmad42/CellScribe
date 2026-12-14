from typing import Annotated

from fastapi import APIRouter, Depends

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.admin.roles.schemas import RoleTable
from cellscribe.modules.admin.roles.service import role_table

router = APIRouter(prefix="/v1/organisations/{organisationId}", tags=["organisations"])


@router.get(
    "/roles",
    operation_id="getRoleTable",
    response_model=RoleTable,
    summary="Get what each role can do",
    description="Read only, from the capability registry. Open to everyone in the organisation.",
)
async def get_role_table(
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.ROLES_READ))],
) -> RoleTable:
    return role_table()


# The roles route of J4.
