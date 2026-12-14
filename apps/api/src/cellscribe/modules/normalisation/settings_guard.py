from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends

from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key


@dataclass(frozen=True)
class WriteGuard:
    expected: IfMatch
    asked: RequestKey


async def write_guard(
    expected: Annotated[IfMatch, Depends(if_match)], asked: Annotated[RequestKey, Depends(request_key)]
) -> WriteGuard:
    return WriteGuard(expected, asked)


# The two headers every settings write needs, If-Match and the idempotency key, read as one dependency.
