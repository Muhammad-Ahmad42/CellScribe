from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.platform import outbound

WELL_KNOWN = "/.well-known/openid-configuration"


async def refuse_private(url: str) -> None:
    try:
        await outbound.check_address(url)
    except outbound.OutboundRefusedError as refused:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/provider_url", detail=refused.reason)]
        ) from refused


def target_of(protocol: str, provider_url: str) -> str:
    base = provider_url.rstrip("/")
    return base + WELL_KNOWN if protocol == "oidc" else base


def read_answer(protocol: str, status: int, body: object) -> str | None:
    if status in (401, 403):
        return "The directory refused the client ID."
    if status != 200:
        return "The directory did not answer as expected."
    if protocol == "oidc" and not (isinstance(body, dict) and "issuer" in body):
        return "The directory's settings could not be read."
    return None


async def ask(protocol: str, provider_url: str) -> str | None:
    try:
        async with outbound.make_client() as client:
            answer = await outbound.fetch(client, "GET", target_of(protocol, provider_url))
    except outbound.OutboundRefusedError as refused:
        return refused.reason
    try:
        body: object = answer.json() if protocol == "oidc" else None
    except ValueError:
        body = None
    return read_answer(protocol, answer.status_code, body)


# What a company sign-in test asks the provider, and the short reasons its answers map to.
