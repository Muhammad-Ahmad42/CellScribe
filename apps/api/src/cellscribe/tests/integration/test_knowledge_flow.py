from collections.abc import Awaitable, Callable
from typing import Any
from uuid import UUID

import pytest

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import RequestKey
from cellscribe.core.problems import ProblemError
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.knowledge import service
from cellscribe.modules.knowledge.answer_schemas import Answer, QuestionCreate
from cellscribe.modules.knowledge.schemas import KnowledgeDocumentPage
from cellscribe.tests.integration.analysis_tools import Scene, build_scene
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.knowledge_tools import (
    DAY,
    MemoryStorage,
    body_of,
    drain,
    gateway_with,
    member_of,
    replies_of,
    rows,
    runtime_of,
    services_of,
    with_context,
)
from cellscribe.tests.knowledge_files import make_pdf

pytestmark = pytest.mark.integration
PASSAGE = "RRC setup success low: check the backhaul link first."
NEW = service.NewDocument(
    "Backhaul procedure", "procedure", make_pdf(PASSAGE), "POST", "/knowledge/documents"
)


class Setup:
    def __init__(self, database: Database, gateway: ScriptedGateway) -> None:
        self.database, self.gateway = database, gateway
        self.scene: Scene = build_scene(database, [DAY])
        self.user = member_of(database, self.scene.workspace)
        self.storage, self.lazy = MemoryStorage(), runtime_of(gateway)

    def run[T](self, work: Callable[[WorkspaceContext], Awaitable[T]]) -> T:
        return with_context(self.database, self.scene.workspace, self.user, work)

    def jobs(self) -> int:
        return drain(self.database, services_of(self.storage, self.lazy))

    def add(self, new: service.NewDocument = NEW, key: str = "doc-1") -> dict[str, Any]:
        async def go(ctx: Any) -> Any:
            return await service.add_knowledge_document(ctx, self.storage, key, new)

        return body_of(self.run(go))

    def cell_name(self) -> str:
        found = rows(self.database, "SELECT name FROM net.cell WHERE id = %s", (self.scene.cells[0],))
        return str(found[0][0])

    def ask(self, text: str, key: str = "q-1") -> UUID:
        async def go(ctx: Any) -> Any:
            asked = RequestKey(key, key.encode().ljust(32, b"x"))
            return await service.ask_question(ctx, self.lazy, asked, QuestionCreate(text=text, issue_id=None))

        return UUID(body_of(self.run(go))["answer"]["id"])

    def answer(self, question: UUID) -> Answer:
        async def go(ctx: Any) -> Answer:
            return await service.get_answer(ctx, question)

        return self.run(go)


def value_key(setup: Setup) -> str:
    return f"value_{setup.scene.cells[0]}_1_{DAY:%Y%m%d}"


def good_answer(setup: Setup) -> list[dict[str, str]]:
    return [
        {"kind": "text", "text": "The setup success was "},
        {"kind": "figure", "fact_key": value_key(setup)},
        {"kind": "text", "text": " that day, so check the backhaul link."},
    ]


def question_text(setup: Setup) -> str:
    return f"What was rrc_setup_sr for {setup.cell_name()} on {DAY.isoformat()}? Check the backhaul link."


def test_knowledge_a_pdf_becomes_chunks_with_768_numbers_and_is_found_by_search(database: Database) -> None:
    setup = Setup(database, gateway_with())
    accepted = setup.add()
    assert accepted["document"]["index_state"] == "indexing"
    assert accepted["job"]["id"].isdigit()
    setup.jobs()
    ws = (setup.scene.workspace,)
    assert rows(database, "SELECT status, chunk_count FROM ai.kb_document WHERE workspace_id = %s", ws) == [
        ("ready", 1)
    ]
    chunk = rows(
        database, "SELECT vector_dims(embedding), content FROM ai.kb_chunk WHERE workspace_id = %s", ws
    )
    assert chunk[0][0] == 768
    assert "backhaul" in chunk[0][1]
    calls = rows(database, "SELECT purpose, outcome, cost FROM ai.model_call WHERE workspace_id = %s", ws)
    assert [(each[0], each[1]) for each in calls] == [("extract", "ok")]
    actions = {
        each[0] for each in rows(database, "SELECT action FROM audit.event WHERE workspace_id = %s", ws)
    }
    assert {"knowledge.document_added", "knowledge.document_indexed", "model.called"} <= actions

    async def search(ctx: Any) -> KnowledgeDocumentPage:
        return await service.list_documents(ctx, setup.lazy, ("backhaul link", None), (50, None))

    page = setup.run(search)
    assert [each.index_state for each in page.data] == ["ready"]
    assert "backhaul" in (page.data[0].passage or "")
    assert page.allowed_actions == ["add"]


def test_knowledge_the_same_key_adds_one_document_and_a_wrong_type_is_refused(database: Database) -> None:
    setup = Setup(database, gateway_with())
    first, again = setup.add(), setup.add()
    assert first["document"]["id"] == again["document"]["id"]
    assert len(setup.storage.objects) == 1
    wrong = service.NewDocument("Binary", "procedure", b"\x00\x01\x02", "POST", "/knowledge/documents")

    async def go(ctx: Any) -> Any:
        return await service.add_knowledge_document(ctx, setup.storage, "doc-2", wrong)

    with pytest.raises(ProblemError) as refused:
        setup.run(go)
    assert refused.value.kind.status == 415
    setup.jobs()


def test_question_gets_a_cited_answer_whose_figures_come_from_the_facts(database: Database) -> None:
    setup = Setup(database, gateway_with())
    setup.gateway.replies.extend(replies_of(good_answer(setup)))
    setup.add()
    setup.jobs()
    asked = setup.ask(question_text(setup))
    assert setup.answer(asked).status == "running"
    setup.jobs()
    answer = setup.answer(asked)
    assert answer.status == "answered"
    ids = {each.id for each in answer.facts}
    figures = [each for each in answer.segments if hasattr(each, "fact_id")]
    assert figures
    assert all(each.fact_id in ids for each in figures)
    assert answer.number_check is not None
    assert answer.number_check.matched == answer.number_check.total == 1
    kinds = {each.kind for each in answer.citations}
    assert {"cell", "document"} <= kinds
    assert answer.facts[0].value is not None
    assert answer.facts[0].unit == "%"
    prompt = setup.gateway.requests[-1].prompt
    assert "<<<DATA" in prompt
    assert "backhaul" in prompt
    purposes = {each[0] for each in rows(database, "SELECT purpose FROM ai.model_call", ())}
    assert {"answer", "extract"} <= purposes
    audited = rows(database, "SELECT action FROM audit.event WHERE target LIKE 'ai.question:%%'", ())
    assert {each[0] for each in audited} == {"question.asked", "question.answered"}


def test_question_two_failed_checks_keep_the_facts_and_no_model_text(database: Database) -> None:
    wrong = [{"kind": "text", "text": "It fell to 42.4242% today."}]
    setup = Setup(database, gateway_with(wrong, wrong))
    asked = setup.ask(question_text(setup))
    setup.jobs()
    answer = setup.answer(asked)
    assert answer.status == "facts_only"
    assert answer.facts_only is not None
    assert answer.facts_only.reason == "number_check"
    assert answer.segments == []
    assert answer.facts
    assert answer.number_check is not None
    assert answer.number_check.mismatches


def test_question_names_and_gaps_are_refused_or_answered_as_not_enough_data(database: Database) -> None:
    setup = Setup(database, gateway_with())
    with pytest.raises(ProblemError) as refused:
        setup.ask("What happened to LHR_123 yesterday?")
    assert refused.value.kind.status == 422
    assert refused.value.errors is not None
    assert refused.value.errors[0].code == "unknown_cells"
    asked = setup.ask("How are things going?", key="q-2")
    setup.jobs()
    answer = setup.answer(asked)
    assert answer.status == "not_enough_data"
    assert answer.not_enough_data is not None
    assert answer.facts == []
    other = member_of(database, setup.scene.workspace)

    async def go(ctx: Any) -> Any:
        return await service.get_answer(ctx, asked)

    with pytest.raises(ProblemError) as hidden:
        with_context(database, setup.scene.workspace, other, go)
    assert hidden.value.kind.status == 404


# Integration tests of D11 and D12: a PDF to chunks, a cited and checked answer, the fallback, the refusals.
