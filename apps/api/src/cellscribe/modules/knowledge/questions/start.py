from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.knowledge.answer_schemas import QuestionCreate
from cellscribe.modules.knowledge.questions.doc import step
from cellscribe.modules.knowledge.questions.understand import Typed, understand
from cellscribe.modules.normalisation import service as normalisation


def day_label(day: date) -> str:
    return f"{day.day} {day.strftime('%b')}"


def not_found_issue() -> ProblemError:
    detail = "No issue with that ID in this workspace."
    return ProblemError(VALIDATION, detail, [FieldError(pointer="/issue_id", detail=detail)])


async def typed_of(session: AsyncSession, body: QuestionCreate) -> tuple[Typed, dict[str, Any] | None]:
    today = datetime.now(UTC).date()
    asked = await understand(session, body.text, today)
    if body.issue_id is None:
        return asked, None
    row = await analysis.issue_row(session, body.issue_id)
    if row is None:
        raise not_found_issue()
    names = await normalisation.cell_names(session, [row["cell_id"]])
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    cell = names[row["cell_id"]].name
    issue = {"id": str(body.issue_id), "cell_name": cell, "kpi_name": kpis[row["slot"]].name}
    issue["day"] = row["day"].isoformat()
    return Typed({cell: row["cell_id"]}, (row["day"],), (row["slot"],)), issue


def skeleton(line: str, understood: dict[str, Any], tool: str) -> dict[str, Any]:
    return {
        "status": "running",
        "understood": understood,
        "understood_line": line,
        "steps": [
            step("understood", detail=line or None),
            step("tool", tool, state="current"),
            step("writing", state="to_do"),
            step("checking", state="to_do"),
        ],
        "segments": [],
        "facts": [],
        "number_check": None,
        "data_used": [],
        "not_checked": [],
        "confidence": None,
        "not_enough_data": None,
        "facts_only": None,
        "citations": [],
        "trace_id": None,
    }


async def start_doc(session: AsyncSession, body: QuestionCreate, *, knowledge: bool) -> dict[str, Any]:
    typed, issue = await typed_of(session, body)
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    chosen = [kpis[slot] for slot in typed.slots if slot in kpis]
    ids = list(typed.cells.values())
    names = await normalisation.cell_names(session, ids) if ids else {}
    shown = [names[each] for each in ids if each in names]
    understood = {
        "cells": [{"id": each.id, "name": each.name} for each in shown],
        "kpis": [{"code": k.code, "name": k.name, "unit": k.unit, "better": k.better} for k in chosen],
        "days": [each.isoformat() for each in typed.days],
    }
    parts = [*(c.name for c in shown), *(k.name for k in chosen), *(day_label(d) for d in typed.days)]
    made = skeleton(" · ".join(parts), understood, "explain_cell" if issue else "kpi_trend")
    work = {"cells": typed.cells, "days": understood["days"], "slots": list(typed.slots)}
    made["issue_id"] = None if body.issue_id is None else str(body.issue_id)
    made["work"] = {**work, "knowledge": knowledge, "issue": issue}
    return made


# Starting a question: its typed fields from plain rules, the issue in context, and the running document.
