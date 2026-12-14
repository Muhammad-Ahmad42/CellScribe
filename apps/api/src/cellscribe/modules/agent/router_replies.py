from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.problems import VALIDATION, ProblemError
from cellscribe.core.zones import zone_on
from cellscribe.modules.agent import audit, reply_edit
from cellscribe.modules.agent.paging import Page, page_of
from cellscribe.modules.agent.reads import export, reply_view
from cellscribe.modules.agent.reads import replies as sent_reads
from cellscribe.modules.agent.reads.replies import SentFilters
from cellscribe.modules.agent.schemas_replies import Reply, ReplyUpdate, SentReplyPage
from cellscribe.modules.agent.texts import EXPORT_TOO_LARGE

router = APIRouter(tags=["replies"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.REPLIES_READ))]
Editor = Annotated[WorkspaceContext, Depends(require(Capability.REPLIES_READ))]
ReplyId = Annotated[UUID, Path(alias="replyId", description="The reply's ID, stable across draft versions.")]
Release = Annotated[
    str | None, Query(pattern="^(on_its_own|after_approval)$", description="How it was released.")
]
Kinds = Annotated[str | None, Query(description="Kinds, comma-separated.", max_length=200)]
Day = Annotated[date | None, Query(description="The day sent, in the workspace's zone.")]
KINDS = frozenset({"reply", "complaint_reply", "external_reply"})
TOO_LARGE = "Too many replies to export at once. Choose a shorter period."


def filters_of(release: Release = None, kind: Kinds = None, day: Day = None) -> SentFilters:
    kinds = tuple(each for each in (kind or "").split(",") if each)
    if not KINDS.issuperset(kinds):
        raise ProblemError(VALIDATION)
    return SentFilters(release, kinds, day)


@router.get(
    "/replies",
    operation_id="listReplies",
    response_model=SentReplyPage,
    summary="List sent replies, newest first",
    description="Sent replies only, cursor-paged at 50, complaint recipients masked. Needs replies.read.",
)
async def list_replies(
    context: Reader,
    state: Annotated[str, Query(pattern="^sent$", description="Only sent is read.")],
    filters: Annotated[SentFilters, Depends(filters_of)],
    page: Annotated[Page, Depends(page_of)],
) -> SentReplyPage:
    del state
    async with context.transaction() as session:
        return await sent_reads.list_sent(session, context, filters, page.cursor, page.limit)


@router.get(
    "/replies/export",
    operation_id="exportReplies",
    summary="Export sent replies as CSV",
    description="Every sent reply the filters match, up to 10,000, else 422. Audited as replies.exported.",
    response_class=Response,
)
async def export_replies(context: Reader, filters: Annotated[SentFilters, Depends(filters_of)]) -> Response:
    day = filters.day
    async with context.transaction() as session:
        rows = await sent_reads.export_rows(session, context, filters)
        if rows is None:
            raise ProblemError(EXPORT_TOO_LARGE, TOO_LARGE)
        zone = await zone_on(session, day or date.today())
        detail: dict[str, object] = {
            "release": filters.release,
            "kind": ",".join(filters.kinds),
            "day": None if day is None else str(day),
            "rows": len(rows),
        }
        await audit.record_person(session, "replies.exported", "agent.reply", detail)
    name = export.file_name(day or date.today())
    return Response(
        export.to_csv(rows, zone),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


@router.get(
    "/replies/{replyId}",
    operation_id="getReply",
    response_model=Reply,
    summary="Read one reply",
    description="The message, draft, approval, delivery and steps; ETag is the version. Needs replies.read.",
)
async def get_reply(context: Reader, response: Response, reply_id: ReplyId) -> Reply:
    async with context.transaction() as session:
        found = await reply_view.compose_reply(session, context, reply_id)
    response.headers["ETag"] = etag(found.version)
    return found


@router.patch(
    "/replies/{replyId}",
    operation_id="updateReply",
    response_model=Reply,
    summary="Edit a reply's text",
    description=(
        "Writes a new draft version, checks it again and rehashes the approval. Needs replies.edit, or "
        "complaints.reply on a complaint reply assigned to the caller."
    ),
)
async def update_reply(
    context: Editor,
    response: Response,
    reply_id: ReplyId,
    body: ReplyUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
) -> Reply:
    found = await reply_edit.edit_reply(context, reply_id, body, expected)
    response.headers["ETag"] = etag(found.version)
    return found


# The reply routes: the sent list and its export, one reply and a person's edit of it.
