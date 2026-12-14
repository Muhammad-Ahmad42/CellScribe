from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Kind = Literal["procedure", "vendor_guide", "past_resolution"]
IndexState = Literal["ready", "indexing", "failed"]
MAX_FILE_BYTES = 20_971_520


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ListQuery(Strict):
    q: str | None = Field(default=None, min_length=1, max_length=200, description="The search.")
    kind: Kind | None = Field(default=None, description="One kind; left out for all.")
    limit: int = Field(default=50, ge=1, le=200, description="How many items a page holds.")
    cursor: str | None = Field(default=None, min_length=1, description="The next_cursor before.")


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class KnowledgeDocument(Strict):
    id: UUID
    title: str = Field(min_length=1, max_length=200)
    kind: Kind
    added_by: PersonRef | None
    added_at: datetime
    cited_count: int = Field(ge=0)
    passage: str | None = Field(min_length=1)
    index_state: IndexState


class KnowledgeDocumentPage(Strict):
    data: list[KnowledgeDocument]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    indexing: int = Field(ge=0)
    allowed_actions: list[Literal["add"]]
    withheld_actions: list[WithheldAction]


class KnowledgeDocumentAccepted(Strict):
    document: KnowledgeDocument
    job: JobRef


class KnowledgeCitation(Strict):
    issue_id: UUID
    note_id: UUID
    cell_name: str = Field(min_length=1)
    day: str
    excerpt: str = Field(min_length=1)


class KnowledgeCitationPage(Strict):
    data: list[KnowledgeCitation]
    next_cursor: str | None = Field(min_length=1)


# The response models of D12's three operations, matching the contract's knowledge schemas.
