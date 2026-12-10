import logging
import re

from cellscribe.core.identity.claims import IdentityClaims, TokenRejectedError
from cellscribe.core.identity.verify import TokenVerifier
from cellscribe.core.problems import UNAUTHENTICATED, ProblemError

logger = logging.getLogger("cellscribe.identity")

BEARER = re.compile(r"^Bearer ([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)$", re.IGNORECASE)
CHALLENGE = {"WWW-Authenticate": "Bearer"}


def unauthenticated() -> ProblemError:
    return ProblemError(UNAUTHENTICATED, headers=CHALLENGE)


def bearer_token(authorization: str | None) -> str:
    match = BEARER.match(authorization or "")
    if match is None:
        logger.info("token refused: no bearer token")
        raise unauthenticated()
    return match.group(1)


async def verified_claims(verifier: TokenVerifier, authorization: str | None) -> IdentityClaims:
    raw = bearer_token(authorization)
    try:
        return await verifier.verify(raw)
    except TokenRejectedError as error:
        logger.info("token refused: %s", error.reason)
        raise unauthenticated() from error


# Reads the bearer token and verifies it; any refusal is one 401 with a Bearer challenge and no reason given.
