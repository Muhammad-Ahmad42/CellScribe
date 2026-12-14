from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Path, Query, Request
from fastapi.responses import Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.integrations.storage.route import storage_of
from cellscribe.modules.ai.service import LazyRuntime
from cellscribe.modules.knowledge import service
from cellscribe.modules.knowledge.answer_schemas import Answer, QuestionAccepted, QuestionCreate
from cellscribe.modules.knowledge.schemas import (
    KnowledgeCitationPage,
    KnowledgeDocumentAccepted,
    KnowledgeDocumentPage,
    ListQuery,
)
from cellscribe.modules.knowledge.upload import UPLOAD_BODY, read_upload

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["questions", "knowledge"])
Asker = Annotated[WorkspaceContext, Depends(require(Capability.QUESTIONS_ASK, release=FlagName.ASK))]
Reader = Annotated[
    WorkspaceContext, Depends(require(Capability.KNOWLEDGE_READ, release=FlagName.KNOWLEDGE_BASE))
]
Manager = Annotated[
    WorkspaceContext, Depends(require(Capability.KNOWLEDGE_MANAGE, release=FlagName.KNOWLEDGE_BASE))
]
QuestionId = Annotated[UUID, Path(alias="questionId", description="The question's ID.")]
DocumentId = Annotated[UUID, Path(alias="documentId", description="The document's ID.")]
WRAPPING_BYTES = 65_536


def model_of(request: Request) -> LazyRuntime | None:
    found = getattr(request.app.state, "model", None)
    return found if isinstance(found, LazyRuntime) else None


@router.post(
    "/questions",
    operation_id="askQuestion",
    status_code=202,
    response_model=QuestionAccepted,
    summary="Ask CellScribe a question about the workspace's data",
    description=(
        "Answers 202 with the running answer and its job. Needs questions.ask and the ask release flag. "
        "A used-up AI budget answers 503. Retried by its Idempotency-Key."
    ),
)
async def ask_question(
    request: Request,
    context: Asker,
    asked: Annotated[RequestKey, Depends(request_key)],
    body: QuestionCreate,
) -> Response:
    return await service.ask_question(context, model_of(request), asked, body)


@router.get(
    "/questions/{questionId}",
    operation_id="getAnswer",
    response_model=Answer,
    summary="Read a question's answer as it stands",
    description="Only the person who asked may read it. Needs questions.ask.",
)
async def get_answer(context: Asker, question_id: QuestionId) -> Answer:
    return await service.get_answer(context, question_id)


@router.get(
    "/knowledge/documents",
    operation_id="listKnowledgeDocuments",
    response_model=KnowledgeDocumentPage,
    summary="List or search the knowledge base",
    description="Newest first, or with q ranked by match with each one's best passage. Needs knowledge.read.",
)
async def list_documents(
    request: Request, context: Reader, found: Annotated[ListQuery, Query()]
) -> KnowledgeDocumentPage:
    return await service.list_documents(
        context, model_of(request), (found.q, found.kind), (found.limit, found.cursor)
    )


@router.post(
    "/knowledge/documents",
    operation_id="addKnowledgeDocument",
    status_code=202,
    response_model=KnowledgeDocumentAccepted,
    openapi_extra={"requestBody": UPLOAD_BODY},
    summary="Add a document to the knowledge base",
    description=(
        "One PDF, Word or plain-text file of at most 20 MB, judged by its content. It is scanned, read "
        "and indexed by its job. Needs knowledge.manage. Retried by its Idempotency-Key."
    ),
)
async def add_document(
    request: Request,
    context: Manager,
    key: Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)],
) -> Response:
    new = await read_upload(request)
    return await service.add_knowledge_document(context, storage_of(request).storage, key, new)


@router.get(
    "/knowledge/documents/{documentId}/citations",
    operation_id="listKnowledgeCitations",
    response_model=KnowledgeCitationPage,
    summary="List the notes that cite a document",
    description="Newest first. Needs knowledge.read.",
)
async def list_citations(context: Reader, document_id: DocumentId) -> KnowledgeCitationPage:
    return await service.list_citations(context, document_id)


# The knowledge routes: askQuestion, getAnswer, the documents' list and add, and a document's citations.
