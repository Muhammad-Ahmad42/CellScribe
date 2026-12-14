import hashlib
import json
from collections.abc import Mapping, Sequence
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery.lists import repository
from cellscribe.modules.delivery.lists.schemas import ChangeCreate, MemberInput
from cellscribe.modules.delivery.shared import address_errors, inside_domains

SUBJECT = "recipient_list_change"
DECISION = "recipient_change_decision"


def digest(list_id: UUID, base: int, change: Mapping[str, Any]) -> str:
    raw = json.dumps({"list": str(list_id), "base": base, "change": change}, sort_keys=True)
    return "sha256:" + hashlib.sha256(raw.encode()).hexdigest()


def body_of(
    rename: Mapping[str, str] | None, adds: Sequence[MemberInput], removes: Sequence[str]
) -> dict[str, Any]:
    return {
        "rename": None if rename is None else dict(rename),
        "adds": [{"address": each.address.strip().lower(), "name": each.name} for each in adds],
        "removes": sorted({each.strip().lower() for each in removes}),
    }


def duplicates(adds: Sequence[MemberInput], prefix: str) -> list[FieldError]:
    seen: set[str] = set()
    found: list[FieldError] = []
    for index, each in enumerate(adds):
        address = each.address.strip().lower()
        if address in seen:
            found.append(FieldError(pointer=f"{prefix}/{index}/address", detail="is listed twice"))
        seen.add(address)
    return found


async def check_adds(session: AsyncSession, adds: Sequence[MemberInput], prefix: str) -> list[FieldError]:
    domains = await inside_domains(session)
    errors = duplicates(adds, prefix)
    for index, each in enumerate(adds):
        errors.extend(address_errors(each.address, f"{prefix}/{index}/address", domains))
    return errors


async def check_change(
    session: AsyncSession, current: Mapping[str, Any], body: ChangeCreate
) -> list[FieldError]:
    errors = await check_adds(session, body.adds, "/adds")
    members = await repository.addresses(session, current["id"])
    for index, each in enumerate(body.adds):
        if each.address.strip().lower() in members:
            errors.append(FieldError(pointer=f"/adds/{index}/address", detail="is already on the list"))
    gone = {each.strip().lower() for each in body.removes}
    if not gone <= members:
        errors.append(FieldError(pointer="/removes", detail="holds an address that is not on the list"))
    kept = (members - gone) | {each.address.strip().lower() for each in body.adds}
    renamed = body.rename is not None and body.rename.strip() != current["name"]
    if not kept:
        errors.append(FieldError(pointer="/removes", detail="would leave the list empty"))
    if not (body.adds or gone or renamed):
        errors.append(FieldError(pointer="/adds", detail="nothing would change"))
    return errors


def refuse(errors: list[FieldError]) -> None:
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


async def apply(session: AsyncSession, change: Mapping[str, Any]) -> None:
    body = change["change"]
    name = change["list_name"] if body.get("rename") is None else body["rename"]["to"]
    await repository.drop_members(session, change["list_id"], body["removes"])
    await repository.add_members(session, change["list_id"], body["adds"])
    await repository.apply_to_list(session, change["list_id"], name)


# What a list change holds: its hash, its checks against the list as it stands, and applying it.
