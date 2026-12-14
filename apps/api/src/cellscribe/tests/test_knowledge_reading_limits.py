import pytest

from cellscribe.modules.knowledge.documents import reading
from cellscribe.modules.knowledge.documents.limits import MAX_TEXT_CHARS, MAX_UNPACKED_BYTES
from cellscribe.modules.knowledge.documents.read_child import accumulate
from cellscribe.modules.knowledge.documents.reading import UnreadableError, detect_type, read_text
from cellscribe.tests.knowledge_files import make_docx, make_pdf


def test_knowledge_limits_text_past_the_cap_is_cut_and_page_reading_stops_early() -> None:
    parts: list[str] = []
    room = accumulate(parts, 10, "x" * 8)
    room = accumulate(parts, room, "y" * 8)
    assert (room, "".join(parts)) == (0, "xxxxxxxxyy")
    found = read_text(make_pdf("word " * (MAX_TEXT_CHARS // 5 + 50_000)), "pdf")
    assert 0 < len(found) <= MAX_TEXT_CHARS


def test_knowledge_limits_a_child_over_the_time_limit_is_killed_and_unreadable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(reading, "WALL_SECONDS", 0.001)
    with pytest.raises(UnreadableError, match="too long"):
        read_text(make_pdf("Backhaul fault procedure"), "pdf")


def test_knowledge_limits_a_word_file_over_the_unpacked_limit_is_refused() -> None:
    big = make_docx("a" * (MAX_UNPACKED_BYTES + 1024))
    assert detect_type(big) is None
    with pytest.raises(UnreadableError, match="unpacked"):
        read_text(big, "docx")


def test_knowledge_limits_the_usual_pdf_and_word_files_are_still_read() -> None:
    assert "Backhaul fault procedure" in read_text(make_pdf("Backhaul fault procedure"), "pdf")
    assert read_text(make_docx("First step."), "docx") == "First step."


# Tests of the document reading limits: the text cap, the child's time limit and the unpacked size limit.
