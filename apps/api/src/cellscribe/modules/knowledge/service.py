from uuid import UUID

from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import RequestKey
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.ai.service import LazyRuntime
from cellscribe.modules.knowledge.answer_schemas import Answer, QuestionCreate
from cellscribe.modules.knowledge.documents import listing
from cellscribe.modules.knowledge.documents.add import NewDocument, add_document
from cellscribe.modules.knowledge.questions import ask
from cellscribe.modules.knowledge.schemas import KnowledgeCitationPage, KnowledgeDocumentPage


async def ask_question(
    context: WorkspaceContext, runtime: LazyRuntime | None, asked: RequestKey, body: QuestionCreate
) -> JSONResponse:
    return await ask.ask_question(context, runtime, asked, body)


async def get_answer(context: WorkspaceContext, question_id: UUID) -> Answer:
    return await ask.get_answer(context, question_id)


async def list_documents(
    context: WorkspaceContext,
    runtime: LazyRuntime | None,
    filters: tuple[str | None, str | None],
    paging: tuple[int, str | None],
) -> KnowledgeDocumentPage:
    return await listing.page_of(context, runtime, filters, paging[0], paging[1])


async def add_knowledge_document(
    context: WorkspaceContext, storage: Storage, key: str, new: NewDocument
) -> JSONResponse:
    return await add_document(context, storage, key, new)


async def list_citations(context: WorkspaceContext, document_id: UUID) -> KnowledgeCitationPage:
    return await listing.list_citations(context, document_id)


__all__ = [
    "NewDocument",
    "add_knowledge_document",
    "ask_question",
    "get_answer",
    "list_citations",
    "list_documents",
]


# Knowledge's published surface: questions and answers, and the documents with their citations.
