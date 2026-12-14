import re
from dataclasses import dataclass
from typing import Annotated

from fastapi import Header

from cellscribe.core.problems import CONTENT_CHANGED, IF_MATCH_REQUIRED, ProblemError

STRONG_TAG = re.compile(r'^"([0-9]{1,18})"$')
LARGEST_VERSION = 2**31 - 1
CHANGED_DETAIL = "This item changed since you opened it."
REQUIRED_DETAIL = "Send the ETag you read as If-Match."


@dataclass(frozen=True)
class IfMatch:
    any_version: bool
    versions: frozenset[int]

    def matches(self, version: int) -> bool:
        return self.any_version or version in self.versions

    def allowed(self) -> list[int] | None:
        return None if self.any_version else sorted(self.versions)


def etag(version: int) -> str:
    if version < 0:
        raise ValueError("a version is never negative")
    return f'"{version}"'


def parse_if_match(value: str | None) -> IfMatch:
    if value is None or not value.strip():
        raise ProblemError(IF_MATCH_REQUIRED, REQUIRED_DETAIL)
    if value.strip() == "*":
        return IfMatch(any_version=True, versions=frozenset())
    versions: set[int] = set()
    for part in value.split(","):
        found = STRONG_TAG.fullmatch(part.strip())
        if found is not None and int(found.group(1)) <= LARGEST_VERSION:
            versions.add(int(found.group(1)))
    return IfMatch(any_version=False, versions=frozenset(versions))


async def if_match(
    value: Annotated[str | None, Header(alias="If-Match", max_length=1024)] = None,
) -> IfMatch:
    return parse_if_match(value)


def require_match(expected: IfMatch, version: int) -> None:
    if not expected.matches(version):
        raise ProblemError(CONTENT_CHANGED, CHANGED_DETAIL)


def require_updated(rowcount: int) -> None:
    if rowcount == 0:
        raise ProblemError(CONTENT_CHANGED, CHANGED_DETAIL)


VERSION_GUARD = "(CAST(:allowed AS integer[]) IS NULL OR version = ANY(CAST(:allowed AS integer[])))"


# Strong ETags "<version>": If-Match read as one, several or *, weak tags never match; 428 absent, 412 stale.
