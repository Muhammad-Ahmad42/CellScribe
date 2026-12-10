from collections.abc import Mapping
from dataclasses import dataclass
from http import HTTPStatus

from pydantic import BaseModel, ConfigDict

PROBLEM_MEDIA_TYPE = "application/problem+json"


class FieldError(BaseModel):
    model_config = ConfigDict(frozen=True)

    pointer: str
    detail: str


class Problem(BaseModel):
    model_config = ConfigDict(frozen=True)

    type: str
    title: str
    status: int
    detail: str | None = None
    instance: str | None = None
    trace_id: str
    errors: list[FieldError] | None = None
    required_roles: list[str] | None = None
    max_age_minutes: int | None = None


@dataclass(frozen=True)
class ProblemType:
    uri: str
    title: str
    status: int


UNAUTHENTICATED = ProblemType("/problems/unauthenticated", "Not signed in", 401)
FORBIDDEN = ProblemType("/problems/forbidden", "Not allowed", 403)
MFA_REQUIRED = ProblemType("/problems/mfa-required", "A fresh two-step check is needed", 403)
NOT_FOUND = ProblemType("/problems/not-found", "Not found", 404)
BAD_INPUT = ProblemType("/problems/validation", "The request is not valid", 400)
VALIDATION = ProblemType("/problems/validation", "The request is not valid", 422)
RATE_LIMITED = ProblemType("/problems/rate-limited", "Too many requests", 429)
INTERNAL = ProblemType("/problems/internal", "Something went wrong", 500)
UNAVAILABLE = ProblemType("/problems/unavailable", "Service unavailable", 503)

BY_STATUS = {
    kind.status: kind
    for kind in (UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, VALIDATION, RATE_LIMITED, INTERNAL, UNAVAILABLE)
}


def problem_type_for_status(status: int) -> ProblemType:
    known = BY_STATUS.get(status)
    if known is not None:
        return known
    try:
        phrase = HTTPStatus(status).phrase
    except ValueError:
        phrase = "Error"
    return ProblemType(f"/problems/http-{status}", phrase, status)


@dataclass(frozen=True)
class ProblemExtras:
    required_roles: tuple[str, ...] | None = None
    max_age_minutes: int | None = None


class ProblemError(Exception):
    def __init__(
        self,
        kind: ProblemType,
        detail: str | None = None,
        errors: list[FieldError] | None = None,
        *,
        headers: Mapping[str, str] | None = None,
        extras: ProblemExtras | None = None,
    ) -> None:
        super().__init__(detail or kind.title)
        self.kind = kind
        self.detail = detail
        self.errors = errors
        self.headers = dict(headers or {})
        self.extras = extras or ProblemExtras()


# The problem+json body, the shared problem types and the error a service raises to answer with one.
