from uuid import UUID

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.knowledge.documents.add import INDEX_KIND
from cellscribe.modules.knowledge.documents.indexing import index_document
from cellscribe.modules.knowledge.questions.answering import answer_question
from cellscribe.modules.knowledge.questions.ask import ANSWER_KIND


class BadPayloadError(ValueError):
    pass


def payload_id(context: JobContext, name: str) -> UUID:
    try:
        return UUID(str(context.payload.get(name)))
    except ValueError as error:
        raise BadPayloadError(name) from error


async def knowledge_index(context: JobContext) -> None:
    await index_document(context, payload_id(context, "document_id"))


async def question_answer(context: JobContext) -> None:
    await answer_question(context, payload_id(context, "question_id"))


KINDS: tuple[JobKind, ...] = (
    JobKind(INDEX_KIND, "workspace", knowledge_index, "Index a knowledge document", timeout_seconds=1800),
    JobKind(ANSWER_KIND, "workspace", question_answer, "Answer a question", timeout_seconds=600),
)


# The knowledge job kinds: knowledge_index (read, chunk and embed a document) and answer_question.
