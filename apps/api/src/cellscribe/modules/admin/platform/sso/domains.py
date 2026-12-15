from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

PUBLIC_MAIL_DOMAINS = frozenset(
    {
        "gmail.com",
        "googlemail.com",
        "outlook.com",
        "hotmail.com",
        "live.com",
        "yahoo.com",
        "icloud.com",
        "me.com",
        "aol.com",
        "proton.me",
        "protonmail.com",
        "gmx.com",
        "mail.com",
        "yandex.com",
        "zoho.com",
    }
)
TAKEN = text("SELECT core.sso_domains_taken(:org, :domains)")
PUBLIC = "This is a public mail domain, so it can't be tied to one company."
HELD = "Another organisation already uses this domain."


def normal(domains: list[str]) -> tuple[str, ...]:
    return tuple(dict.fromkeys(each.strip().lower().rstrip(".") for each in domains))


async def check(session: AsyncSession, organisation_id: UUID, domains: tuple[str, ...]) -> None:
    held = set((await session.scalar(TAKEN, {"org": organisation_id, "domains": list(domains)})) or [])
    errors = [
        FieldError(pointer=f"/domains/{index}", detail=PUBLIC if each in PUBLIC_MAIL_DOMAINS else HELD)
        for index, each in enumerate(domains)
        if each in PUBLIC_MAIL_DOMAINS or each in held
    ]
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


# The domains an organisation may save: lower case, not a public mail domain, not held by another one.
