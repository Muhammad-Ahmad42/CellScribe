from dataclasses import dataclass
from typing import Any

from cellscribe.modules.ai.service import Packet
from cellscribe.modules.knowledge.documents.retrieval import Passage
from cellscribe.modules.knowledge.questions.compose import Composed

HIGH = 75
MEDIUM = 50
NO_CELL = "Name a cell in the question, for example NR_0412_2, so CellScribe can look up its data."
NO_DAY = "Name a day in the question, for example 17 Nov, so CellScribe can look up its data."
NO_FACTS = "The files hold no values for that cell and day, so CellScribe cannot answer from them."
PASSAGES_NOT_CHECKED = (
    "Passages from the knowledge base are advice in words; they are not checked against the data."
)


@dataclass(frozen=True)
class Finished:
    packet: Packet
    facts: list[dict[str, Any]]
    composed: Composed | None
    passages: list[Passage]
    refused: str | None = None
    searched: bool = False


def step(
    kind: str,
    tool: str | None = None,
    detail: str | None = None,
    rows: int | None = None,
    state: str = "done",
) -> dict[str, Any]:
    return {"kind": kind, "tool": tool, "detail": detail, "rows": rows, "state": state}


def confidence_of(packet: Packet) -> dict[str, Any] | None:
    fact = packet.fact("cause_confidence")
    if fact is None:
        return None
    pct = max(0, min(100, int(fact.value)))
    word = "High" if pct >= HIGH else "Medium" if pct >= MEDIUM else "Low"
    return {"pct": pct, "word": word, "basis": "The leading cause's probability for the issue"}


def citations_of(work: dict[str, Any], passages: list[Passage]) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    issue = work.get("issue")
    if issue is not None:
        found.append({"kind": "issue", "note": None, **issue})
    found.extend({"kind": "cell", "id": cell_id, "name": name} for name, cell_id in work["cells"].items())
    seen: set[str] = set()
    for each in passages:
        if str(each.document_id) not in seen:
            seen.add(str(each.document_id))
            found.append({"kind": "document", "id": str(each.document_id), "title": each.title})
    return found


def steps_of(done: Finished, understood_line: str) -> list[dict[str, Any]]:
    kind = "explain_cell" if done.packet.fact("cause_confidence") is not None else "kpi_trend"
    found = [step("understood", detail=understood_line), step("tool", kind, None, len(done.facts))]
    if done.searched:
        found.append(step("tool", "search_knowledge", None, len(done.passages)))
    return [*found, step("writing"), step("checking")]


def final_doc(base: dict[str, Any], done: Finished, understood_line: str) -> dict[str, Any]:
    work = base["work"]
    composed = done.composed
    status = "answered"
    reason: dict[str, str] | None = None
    held: dict[str, str] | None = None
    if done.refused is not None:
        status, reason = "not_enough_data", {"reason": done.refused}
    elif composed is not None and composed.held_reason is not None:
        status, held = "facts_only", {"reason": composed.held_reason}
    more = [PASSAGES_NOT_CHECKED] if done.passages else []
    used = [*done.packet.data_used, *(["Knowledge base passages"] if done.passages else [])]
    return {
        **base,
        "status": status,
        "steps": steps_of(done, understood_line),
        "segments": [] if composed is None or held else composed.segments,
        "facts": done.facts,
        "number_check": None if composed is None else composed.number_check,
        "data_used": used,
        "not_checked": [*done.packet.not_checked, *more],
        "confidence": None if status != "answered" else confidence_of(done.packet),
        "not_enough_data": reason,
        "facts_only": held,
        "citations": citations_of(work, [] if status != "answered" else done.passages),
    }


# The answer document kept in `sources`: its steps, segments, facts, checks, confidence and citations.
