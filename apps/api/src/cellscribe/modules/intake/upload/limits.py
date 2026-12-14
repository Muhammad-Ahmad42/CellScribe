import os
from collections.abc import Mapping

from fastapi import Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import RATE_LIMITED, UNAVAILABLE, ProblemError
from cellscribe.core.rate_limits import Rule, take

MEMBER_VARIABLE = "CELLSCRIBE_UPLOAD_MEMBER_LIMIT"
WORKSPACE_VARIABLE = "CELLSCRIBE_UPLOAD_WORKSPACE_LIMIT"
WINDOW_SECONDS = 3600


class UploadLimits(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    member_limit: int = Field(ge=1)
    workspace_limit: int = Field(ge=1)


def load_upload_limits(environ: Mapping[str, str] | None = None) -> UploadLimits:
    source = os.environ if environ is None else environ
    return UploadLimits.model_validate(
        {"member_limit": source.get(MEMBER_VARIABLE), "workspace_limit": source.get(WORKSPACE_VARIABLE)}
    )


def limits_of(request: Request) -> UploadLimits:
    found = getattr(request.app.state, "upload_limits", None)
    if isinstance(found, UploadLimits):
        return found
    try:
        found = load_upload_limits()
    except ValidationError:
        raise ProblemError(UNAVAILABLE) from None
    request.app.state.upload_limits = found
    return found


async def count_upload(context: WorkspaceContext, request: Request) -> None:
    limits = limits_of(request)
    rules = (
        (
            Rule("upload_member", limits.member_limit, WINDOW_SECONDS),
            f"{context.workspace_id}:{context.user_id}",
        ),
        (Rule("upload_workspace", limits.workspace_limit, WINDOW_SECONDS), str(context.workspace_id)),
    )
    async with context.transaction() as session:
        for rule, subject in rules:
            verdict = await take(session, rule, subject)
            if not verdict.allowed:
                raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})


# Upload rate limits an hour, per member and per workspace, from the environment with no defaults.
