from typing import Any
from uuid import uuid4

from cellscribe.modules.ai.service import Packet
from cellscribe.modules.knowledge.documents.retrieval import Passage
from cellscribe.modules.knowledge.questions.compose import Composed
from cellscribe.modules.knowledge.questions.doc import Finished, citations_of, final_doc

ISSUE = {"id": str(uuid4()), "cell_name": "NR_0412_2", "kpi_name": "Drop rate", "day": "2026-11-17"}


def passage(document_id: Any, title: str) -> Passage:
    return Passage(uuid4(), document_id, title, "Check the backhaul link.", 0.1)


def base() -> dict[str, Any]:
    return {"work": {"cells": {"NR_0412_2": 7}, "issue": ISSUE}, "understood_line": "x"}


def finished(composed: Composed | None, passages: list[Passage], refused: str | None = None) -> Finished:
    return Finished(Packet(facts=()), [], composed, passages, refused, True)


def test_citations_name_the_issue_the_cell_and_each_document_once() -> None:
    doc_id = uuid4()
    found = citations_of(base()["work"], [passage(doc_id, "Backhaul"), passage(doc_id, "Backhaul")])
    assert [each["kind"] for each in found] == ["issue", "cell", "document"]
    assert found[1] == {"kind": "cell", "id": 7, "name": "NR_0412_2"}
    assert found[2] == {"kind": "document", "id": str(doc_id), "title": "Backhaul"}


def test_citations_without_an_issue_or_passages_hold_only_the_cells() -> None:
    work = {"cells": {"NR_0412_2": 7}, "issue": None}
    assert [each["kind"] for each in citations_of(work, [])] == ["cell"]


def test_a_held_back_or_refused_answer_cites_no_document() -> None:
    cited = [passage(uuid4(), "Backhaul")]
    held = Composed(None, [], None, "number_check")
    shown = final_doc(base(), finished(held, cited), "x")
    refused = final_doc(base(), finished(None, cited, "No facts"), "x")
    assert "document" not in {each["kind"] for each in shown["citations"]}
    assert "document" not in {each["kind"] for each in refused["citations"]}


def test_an_answered_answer_cites_the_documents_it_was_written_from() -> None:
    cited = [passage(uuid4(), "Backhaul")]
    done = Composed("Text.", [{"text": "Text."}], {"matched": 0, "total": 0, "mismatches": []}, None)
    shown = final_doc(base(), finished(done, cited), "x")
    assert "document" in {each["kind"] for each in shown["citations"]}


# Unit tests for the citations kept on D11's answer documents.
