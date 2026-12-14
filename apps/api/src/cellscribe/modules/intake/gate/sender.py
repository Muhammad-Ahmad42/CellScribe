import re
from email.utils import getaddresses

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.auth_results import MethodResult, parse

_DOMAIN = re.compile(r"[a-z0-9]([a-z0-9.-]*[a-z0-9])?")
ALLOWED = text(
    "SELECT 1 FROM intake.sender_allowlist WHERE workspace_id = core.current_workspace() "
    "AND ((kind = 'address' AND pattern = :address) "
    "OR (kind = 'domain' AND pattern IN (:domain, '@' || :domain))) LIMIT 1"
)


def domain_of(address: str) -> str:
    return address.rpartition("@")[2].lower() if "@" in address else ""


def several_addresses(header: str) -> bool:
    return len([pair for pair in getaddresses([header]) if pair[1]]) != 1


def aligned(domain: str, from_domain: str) -> bool:
    found = domain.lower().rstrip(".")
    return _DOMAIN.fullmatch(found) is not None and (
        found == from_domain or from_domain.endswith("." + found)
    )


def _domain_property(result: MethodResult) -> str:
    if result.method == "dkim":
        value = result.properties.get("header.d") or result.properties.get("header.i") or ""
        return value.rpartition("@")[2]
    if result.method == "spf":
        return result.properties.get("smtp.mailfrom", "").rpartition("@")[2]
    return ""


def _aligned_pass(results: list[MethodResult], from_domain: str) -> bool:
    return any(
        result.verdict == "pass" and aligned(_domain_property(result), from_domain)
        for result in results
        if result.method in ("spf", "dkim")
    )


def dmarc_verdict(results: list[MethodResult], from_domain: str | None) -> str | None:
    policy = [item for item in results if item.method == "dmarc" and item.verdict != "none"]
    if not policy:
        return None
    if len(policy) > 1:
        return "fail"
    only = policy[0]
    if only.verdict == "pass" and from_domain is not None:
        header_from = only.properties.get("header.from", "").rstrip(".")
        return "pass" if header_from == from_domain else "fail"
    return only.verdict


def authentication_passes(raw: str, from_address: str) -> bool:
    from_domain = domain_of(from_address)
    results = parse(raw) if from_domain else None
    if results is None:
        return False
    verdict = dmarc_verdict(results, from_domain)
    if verdict is not None:
        return verdict == "pass"
    return _aligned_pass(results, from_domain)


async def is_allowed(session: AsyncSession, address: str) -> bool:
    if "@" not in address:
        return False
    values = {"address": address.lower(), "domain": domain_of(address)}
    return await session.scalar(ALLOWED, values) is not None


def reply_to_differs(headers: dict[str, object], from_address: str) -> bool:
    raw = headers.get("reply_to")
    if not isinstance(raw, str) or not raw.strip():
        return False
    return {address.lower() for _, address in getaddresses([raw]) if address} != {from_address}


# The sender checks: several From addresses, the allowlist by exact address or domain, signed authentication.
