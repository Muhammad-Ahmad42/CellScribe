import asyncio
import json
from datetime import date
from typing import Any

import httpx2
import pytest
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from cellscribe.core.error_handlers import install_error_handlers
from cellscribe.integrations.model_gateway.embeddings import embed_texts, unit_length
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.types import EMBEDDING_DIMENSIONS, Embedder, ModelCallError
from cellscribe.modules.knowledge.documents.chunking import MAX_CHARS, chunk_text
from cellscribe.modules.knowledge.documents.reading import UnreadableError, detect_type, read_text
from cellscribe.modules.knowledge.questions.understand import days_in
from cellscribe.modules.knowledge.upload import read_upload
from cellscribe.tests.knowledge_files import make_docx, make_pdf

SENTENCE = "Check the backhaul link before the radio settings. "


def test_knowledge_a_pdf_a_word_file_and_text_are_read_by_their_content() -> None:
    pdf, word = make_pdf("Backhaul fault procedure"), make_docx("First step.", "Second step.")
    assert (detect_type(pdf), detect_type(word), detect_type(b"plain words")) == ("pdf", "docx", "text")
    assert detect_type(b"\x00\x01binary") is None
    assert "Backhaul fault procedure" in read_text(pdf, "pdf")
    assert read_text(word, "docx") == "First step.\n\nSecond step."
    with pytest.raises(UnreadableError):
        read_text(b"%PDF-1.4 broken", "pdf")


def test_knowledge_text_is_split_into_chunks_of_bounded_size_with_overlap() -> None:
    chunks = chunk_text((SENTENCE * 3 + "\n\n") * 20)
    assert len(chunks) > 1
    assert all(len(each) <= MAX_CHARS + 200 for each in chunks)
    assert chunk_text("One short paragraph.") == ["One short paragraph."]
    assert chunk_text("   \n\n  ") == []


def test_knowledge_the_scripted_embedding_puts_shared_words_close_together() -> None:
    gateway = ScriptedGateway([])
    assert isinstance(gateway, Embedder)
    reply = asyncio.run(gateway.embed(["rrc setup success low", "rrc setup success drop", "unrelated text"]))
    assert all(len(each) == EMBEDDING_DIMENSIONS for each in reply.vectors)
    near = sum(a * b for a, b in zip(reply.vectors[0], reply.vectors[1], strict=True))
    far = sum(a * b for a, b in zip(reply.vectors[0], reply.vectors[2], strict=True))
    assert near > far
    assert abs(sum(each * each for each in reply.vectors[0]) - 1) < 1e-9


def gemini_client(size: int, seen: list[dict[str, Any]]) -> httpx2.AsyncClient:
    def handle(request: httpx2.Request) -> httpx2.Response:
        body = json.loads(request.content)
        seen.append({"url": str(request.url), "key": request.headers["x-goog-api-key"], **body})
        count = len(body["requests"])
        return httpx2.Response(200, json={"embeddings": [{"values": [3.0] + [4.0] * (size - 1)}] * count})

    return httpx2.AsyncClient(transport=httpx2.MockTransport(handle))


def test_knowledge_the_gemini_embedding_asks_for_768_numbers_and_scales_them() -> None:
    seen: list[dict[str, Any]] = []
    reply = asyncio.run(
        embed_texts(gemini_client(EMBEDDING_DIMENSIONS, seen), "k1", "gemini-embedding-001", ["a", "b"], True)
    )
    assert seen[0]["url"].endswith("/models/gemini-embedding-001:batchEmbedContents")
    first = seen[0]["requests"][0]
    assert (first["taskType"], first["outputDimensionality"]) == ("RETRIEVAL_QUERY", 768)
    assert len(reply.vectors) == 2
    assert abs(sum(each * each for each in reply.vectors[0]) - 1) < 1e-9
    assert unit_length([0.0, 0.0]) == [0.0, 0.0]


def test_knowledge_a_wrong_sized_embedding_is_refused() -> None:
    with pytest.raises(ModelCallError) as refused:
        asyncio.run(embed_texts(gemini_client(10, []), "k1", "gemini-embedding-001", ["a"], False))
    assert refused.value.code == "wrong_size"


def upload_app() -> TestClient:
    app = FastAPI()

    @app.post("/add")
    async def add(request: Request) -> dict[str, object]:
        new = await read_upload(request)
        return {"title": new.title, "kind": new.kind, "size": len(new.data)}

    install_error_handlers(app)
    return TestClient(app)


def test_knowledge_the_add_form_is_read_from_multipart_and_a_missing_file_is_refused() -> None:
    client = upload_app()
    sent = client.post(
        "/add", data={"title": "T", "kind": "procedure"}, files={"file": ("a.txt", b"hello", "text/plain")}
    )
    assert sent.json() == {"title": "T", "kind": "procedure", "size": 5}
    bare = client.post("/add", data={"title": "T", "kind": "procedure"}, files={"x": ("a.txt", b"hi")})
    assert bare.status_code == 422


def test_question_days_are_read_from_dates_and_day_words() -> None:
    today = date(2026, 11, 18)
    assert days_in("Why did it drop on 17 Nov?", today) == (date(2026, 11, 17),)
    assert days_in("Look at 2026-11-10 and yesterday", today) == (date(2026, 11, 10), date(2026, 11, 17))
    assert days_in("What about 30 Dec?", today) == (date(2025, 12, 30),)
    assert days_in("nothing here", today) == ()


# Unit tests of the knowledge base: reading by content, chunking, the embedding adapters, question days.
