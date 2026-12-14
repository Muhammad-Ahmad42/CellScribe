from uuid import UUID

from cellscribe.modules.intake.service import PersonRef, person_of
from cellscribe.modules.knowledge.documents.repository import DocumentRow
from cellscribe.modules.knowledge.schemas import IndexState, KnowledgeDocument
from cellscribe.modules.knowledge.schemas import PersonRef as Person

STATES: dict[str, IndexState] = {"processing": "indexing", "ready": "ready", "failed": "failed"}


def person_view(names: dict[UUID, str], user_id: UUID | None) -> Person | None:
    if user_id is None:
        return None
    shown: PersonRef = person_of(names, user_id)
    return Person(id=shown.id, name=shown.name)


def document_view(
    row: DocumentRow, names: dict[UUID, str], cited: int, passage: str | None
) -> KnowledgeDocument:
    return KnowledgeDocument.model_validate(
        {
            "id": row.id,
            "title": row.title,
            "kind": row.kind,
            "added_by": person_view(names, row.created_by),
            "added_at": row.created_at,
            "cited_count": cited,
            "passage": passage,
            "index_state": STATES[row.status],
        }
    )


# One knowledge document as the contract shows it: kind, who added it, its state and its best passage.
