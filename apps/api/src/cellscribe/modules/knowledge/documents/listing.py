import base64
import binascii
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.ai.calls.embedding import metered_embed
from cellscribe.modules.ai.calls.runtime import LazyRuntime
from cellscribe.modules.ai.calls.types import BudgetHeldError, BudgetStoppedError
from cellscribe.modules.intake import service as intake
from cellscribe.modules.knowledge.documents import queries, repository
from cellscribe.modules.knowledge.documents.queries import Found
from cellscribe.modules.knowledge.documents.repository import vector_text
from cellscribe.modules.knowledge.runtime import resolve
from cellscribe.modules.knowledge.schemas import (
    KnowledgeCitationPage,
    KnowledgeDocumentPage,
    WithheldAction,
)
from cellscribe.modules.knowledge.view import document_view

PASSAGE_CHARS = 240


def bad_cursor() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(body: dict[str, str | int]) -> str:
    return base64.urlsafe_b64encode(json.dumps(body, separators=(",", ":")).encode()).decode().rstrip("=")


def decode(cursor: str | None) -> dict[str, str]:
    if cursor is None:
        return {}
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        return {str(k): str(v) for k, v in found.items()}
    except (binascii.Error, ValueError, AttributeError) as error:
        raise bad_cursor() from error


def short(passage: str | None) -> str | None:
    if passage is None:
        return None
    flat = " ".join(passage.split())
    return flat[:PASSAGE_CHARS] if flat else None


async def query_vector(context: WorkspaceContext, runtime: LazyRuntime | None, query: str) -> str | None:
    model = resolve(runtime)
    if model is None:
        return None
    try:
        result = await metered_embed(context.sessions, model, context.workspace_id, [query], query=True)
    except (BudgetHeldError, BudgetStoppedError):
        return None
    return vector_text(result.vectors[0]) if result.outcome == "ok" and result.vectors else None


def withheld(context: WorkspaceContext) -> tuple[list[str], list[WithheldAction]]:
    if Capability.KNOWLEDGE_MANAGE in context.capabilities:
        return ["add"], []
    roles = list(required_roles_text(Capability.KNOWLEDGE_MANAGE))
    reason = f"This needs the {role_list_text(tuple(roles))} role."
    return [], [WithheldAction(action="add", code="missing_capability", reason=reason, required_roles=roles)]


async def page_of(
    context: WorkspaceContext,
    runtime: LazyRuntime | None,
    filters: tuple[str | None, str | None],
    size: int,
    cursor: str | None,
) -> KnowledgeDocumentPage:
    query, kind = filters
    marker = decode(cursor)
    vector = None if query is None else await query_vector(context, runtime, query)
    skip = int(marker.get("skip", "0")) if marker.get("skip", "0").isdigit() else 0
    async with context.transaction() as session:
        if query is None:
            after = (datetime.fromisoformat(marker["at"]), UUID(marker["id"])) if marker else None
            found = await queries.newest(session, kind, size + 1, after)
        elif vector is not None:
            found = await queries.by_vector(session, kind, vector, size + 1, skip)
        else:
            found = await queries.by_words(session, kind, query, size + 1, skip)
        count = await queries.total(session, kind, ready_only=query is not None)
        waiting = await queries.indexing(session)
        names = await intake.member_names(session)
    return shaped(context, found, (names, count, waiting), size, (query is not None, skip))


def shaped(
    context: WorkspaceContext,
    found: list[Found],
    totals: tuple[dict[UUID, str], int, int],
    size: int,
    searching: tuple[bool, int],
) -> KnowledgeDocumentPage:
    names, count, waiting = totals
    page, more = found[:size], len(found) > size
    allowed, held = withheld(context)
    data = [document_view(each.row, names, 0, short(each.passage) if searching[0] else None) for each in page]
    if not more or not page:
        following = None
    elif searching[0]:
        following = encode({"skip": searching[1] + size})
    else:
        following = encode({"at": page[-1].row.created_at.isoformat(), "id": str(page[-1].row.id)})
    return KnowledgeDocumentPage.model_validate(
        {
            "data": data,
            "next_cursor": following,
            "total": count,
            "indexing": waiting,
            "allowed_actions": allowed,
            "withheld_actions": held,
        }
    )


async def list_citations(context: WorkspaceContext, document_id: UUID) -> KnowledgeCitationPage:
    async with context.transaction() as session:
        if await repository.document_by_id(session, document_id) is None:
            raise ProblemError(NOT_FOUND)
    return KnowledgeCitationPage(data=[], next_cursor=None)


# D12's list and search: newest first, nearest chunks by vector, or chunks holding the words; and citations.
