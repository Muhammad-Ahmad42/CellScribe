import re
from collections.abc import Mapping
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.problems import FieldError
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.cursor import decode_row, encode_row
from cellscribe.modules.delivery.sending import outbound

FORMER = "Former member"
ADDRESS = re.compile(r"^[^@\s,;<>]{1,64}@[^@\s,;<>]{1,189}\.[^@\s,;<>]{2,}$")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: str
    code: str
    reason: str = Field(min_length=1)
    required_roles: list[str]


class Option(Strict):
    id: UUID
    name: str = Field(min_length=1)


def withheld_for(action: str, capability: Capability) -> WithheldAction:
    roles = list(required_roles_text(capability))
    return WithheldAction(
        action=action, code="missing_capability", reason="Your role can't do this.", required_roles=roles
    )


def waiting_withheld(action: str) -> WithheldAction:
    reason = "A change to this list is waiting for approval."
    return WithheldAction(action=action, code="change_waiting", reason=reason, required_roles=[])


async def names(session: AsyncSession) -> Mapping[UUID, str]:
    return {UUID(str(each["user_id"])): str(each["display_name"]) for each in await outbound.members(session)}


def person(known: Mapping[UUID, str], user: UUID | None) -> PersonRef | None:
    return None if user is None else PersonRef(id=user, name=known.get(user) or FORMER)


async def inside_domains(session: AsyncSession) -> list[str]:
    found = await repository.policy(session)
    return [] if found is None else [str(each).lower() for each in found["inside_domains"] or []]


def address_errors(address: str, pointer: str, domains: list[str]) -> list[FieldError]:
    clean = address.strip().lower()
    if not ADDRESS.fullmatch(clean):
        return [FieldError(pointer=pointer, detail="is not an email address")]
    if clean.rsplit("@", 1)[-1] not in domains:
        return [FieldError(pointer=pointer, detail="is outside the company's domains")]
    return []


def page_bounds(cursor: str | None, limit: int) -> tuple[int, int]:
    return decode_row(cursor), limit + 1


def next_cursor(offset: int, limit: int, found: int) -> str | None:
    return encode_row(offset + limit) if found > limit else None


# Pieces the delivery parts share: people, withheld actions, address checks and offset paging.
