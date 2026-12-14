from datetime import UTC, datetime, timedelta
from typing import Literal

from pydantic import Field

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.licence.models import LicenceState, LicenceStatus
from cellscribe.core.licence.service import read_licence
from cellscribe.modules.admin.schemas import ContractModel
from cellscribe.modules.admin.settings.withheld import WithheldAction, missing_capability
from cellscribe.modules.commercial import plans

GRACE_DAYS = 30
SOON = timedelta(days=30)
FEATURE_WORDS = {
    "ask": "Ask CellScribe",
    "knowledge_base": "Knowledge base",
    "single_sign_on": "Single sign-on",
    "field": "Field app",
}
State = Literal["valid", "expiring", "grace", "read_only"]


class LicenceFeature(ContractModel):
    id: str = Field(pattern=plans.ID_PATTERN.pattern)
    label: str = Field(min_length=1)


class LicenceLimits(ContractModel):
    cells: int | None = Field(ge=0)
    workspaces: int | None = Field(ge=0)


class Licence(ContractModel):
    licensed_to: str = Field(min_length=1)
    state: State
    expires_at: datetime
    read_only_from: datetime | None
    limits: LicenceLimits
    grace_days: int = Field(ge=0)
    key_id: str = Field(min_length=1)
    features: list[LicenceFeature]


class LicenceRead(ContractModel):
    licence: Licence | None
    allowed_actions: list[Literal["upload"]]
    withheld_actions: list[WithheldAction]


def state_at(expires: datetime, now: datetime) -> State:
    if now < expires:
        return "expiring" if expires - now <= SOON else "valid"
    return "grace" if now < expires + timedelta(days=GRACE_DAYS) else "read_only"


def feature_of(identifier: str) -> LicenceFeature | None:
    if not plans.ID_PATTERN.fullmatch(identifier):
        return None
    return LicenceFeature(id=identifier, label=FEATURE_WORDS.get(identifier, plans.words(identifier)))


def licence_view(status: LicenceStatus, now: datetime) -> Licence | None:
    usable = status.state in (LicenceState.VALID, LicenceState.EXPIRED)
    if not usable or status.expires_at is None or status.customer is None or status.licence_id is None:
        return None
    expired = status.state is LicenceState.EXPIRED
    found = [feature_of(each) for each in status.features]
    return Licence(
        licensed_to=status.customer,
        state=state_at(status.expires_at, now),
        expires_at=status.expires_at,
        read_only_from=status.expires_at + timedelta(days=GRACE_DAYS) if expired else None,
        limits=LicenceLimits(cells=status.limit("cells"), workspaces=status.limit("workspaces")),
        grace_days=GRACE_DAYS,
        key_id=status.licence_id,
        features=[each for each in found if each is not None],
    )


def read_view(context: OrganisationContext, now: datetime | None = None) -> LicenceRead:
    moment = now or datetime.now(UTC)
    shown = licence_view(read_licence(now=moment), moment)
    if Capability.LICENCE_MANAGE in context.capabilities:
        return LicenceRead(licence=shown, allowed_actions=["upload"], withheld_actions=[])
    held = [missing_capability("upload", Capability.LICENCE_MANAGE, "install a licence")]
    return LicenceRead(licence=shown, allowed_actions=[], withheld_actions=held)


# J19's read: the signed file in force through the core reader, its state worked out here, never in the web.
