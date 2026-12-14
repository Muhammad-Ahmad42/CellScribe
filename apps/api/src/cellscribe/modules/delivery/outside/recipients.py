from collections.abc import Mapping, Sequence
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.sending.queue import inside


async def snapshot(session: AsyncSession, list_id: UUID | None) -> list[dict[str, Any]]:
    if list_id is None:
        return []
    found = await repository.recipient_list(session, list_id)
    if found is None or found["status"] != "approved":
        return []
    addresses = await repository.list_addresses(session, list_id)
    if not addresses:
        return []
    return [
        {
            "kind": "list",
            "label": str(found["name"]),
            "count": len(addresses),
            "list_id": str(list_id),
            "addresses": addresses,
        }
    ]


async def inside_domains(session: AsyncSession) -> list[str]:
    found = await repository.policy(session)
    return [] if found is None else [str(each).lower() for each in found["inside_domains"] or []]


def addresses_of(recipients: Sequence[Mapping[str, Any]]) -> list[str]:
    seen: dict[str, None] = {}
    for each in recipients:
        for address in each.get("addresses", []):
            seen[str(address).lower()] = None
    return list(seen)


def is_outside(address: str, domains: list[str]) -> bool:
    return not inside(address, domains)


# The recipients of an outside send: the approved list as frozen into the pack, and who is outside.
