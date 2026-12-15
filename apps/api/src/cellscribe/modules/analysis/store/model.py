import json
from dataclasses import dataclass
from datetime import date, datetime

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.engine.bayes import Model, from_json
from cellscribe.modules.analysis.engine.constants import MODEL_LABELS_MAX

LOAD = text(
    "SELECT model, labels, through FROM analysis.cause_model WHERE workspace_id = core.current_workspace()"
)
SAVE = text(
    "INSERT INTO analysis.cause_model (workspace_id, model, labels, through) "
    "VALUES (core.current_workspace(), CAST(:model AS jsonb), :labels, :through) "
    "ON CONFLICT (workspace_id) DO UPDATE SET model = EXCLUDED.model, labels = EXCLUDED.labels, "
    "through = EXCLUDED.through, trained_at = now()"
)
LABELS = text(
    "SELECT l.issue_id, l.cause_code, l.verdict, l.right_cause_code, i.cell_id, i.day, "
    "max(l.created_at) AS at FROM ai.cause_label_latest l "
    "JOIN analysis.issue i ON i.workspace_id = l.workspace_id AND i.id = l.issue_id "
    "WHERE l.workspace_id = core.current_workspace() "
    "GROUP BY l.issue_id, l.cause_code, l.verdict, l.right_cause_code, i.cell_id, i.day "
    "ORDER BY max(l.created_at) DESC, l.issue_id, l.cause_code LIMIT :cap"
)


@dataclass(frozen=True)
class Stored:
    model: Model
    through: datetime | None


@dataclass(frozen=True)
class Decision:
    cause: str
    cell_id: int
    day: date
    at: datetime


async def load(session: AsyncSession) -> Stored | None:
    row = (await session.execute(LOAD)).first()
    return None if row is None else Stored(from_json(row.model), row.through)


async def save(session: AsyncSession, model: Model, through: datetime | None) -> None:
    values = {"model": json.dumps(model.as_json()), "labels": model.labels, "through": through}
    await session.execute(SAVE, values)


async def decisions(session: AsyncSession) -> list[Decision]:
    found: list[Decision] = []
    for row in (await session.execute(LABELS, {"cap": MODEL_LABELS_MAX})).all():
        cause = row.cause_code if row.verdict == "accepted" else row.right_cause_code
        if cause is not None:
            found.append(Decision(cause, row.cell_id, row.day, row.at))
    return found


# The stored cause model of the workspace, and the engineers' decisions read from ai's latest-label view.
