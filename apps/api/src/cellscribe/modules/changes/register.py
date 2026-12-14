from datetime import UTC, datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.changes import repository, views
from cellscribe.modules.changes import verification_repository as verifications
from cellscribe.modules.changes.repository import NewChange
from cellscribe.modules.changes.schemas import ChangeCreate
from cellscribe.modules.normalisation import service as normalisation

VERIFY = "verify_change"
FUTURE_SLACK = timedelta(minutes=5)


def _times(body: ChangeCreate, now: datetime) -> list[FieldError]:
    found: list[FieldError] = []
    mine, other = ("done_at", "planned_at") if body.status == "done" else ("planned_at", "done_at")
    given = body.done_at if body.status == "done" else body.planned_at
    if given is None:
        found.append(FieldError(pointer=f"/{mine}", detail="is required with this status"))
    elif given.tzinfo is None:
        found.append(FieldError(pointer=f"/{mine}", detail="needs a time zone"))
    elif body.status == "done" and given > now + FUTURE_SLACK:
        found.append(FieldError(pointer=f"/{mine}", detail="can't be in the future"))
    if (body.planned_at if mine == "done_at" else body.done_at) is not None:
        found.append(FieldError(pointer=f"/{other}", detail="must be empty with this status"))
    return found


async def _unknown(session: AsyncSession, body: ChangeCreate) -> list[FieldError]:
    found: list[FieldError] = []
    if len(set(body.cell_ids)) != len(body.cell_ids):
        found.append(FieldError(pointer="/cell_ids", detail="lists a cell twice"))
    known = await normalisation.cell_names(session, body.cell_ids)
    found.extend(
        FieldError(
            pointer=f"/cell_ids/{n}", detail="No cell with this key in this workspace.", code="unknown_cells"
        )
        for n, each in enumerate(body.cell_ids)
        if each not in known
    )
    if body.target_kpi is not None:
        catalogue = await normalisation.kpi_catalogue(session, with_retired=True)
        if body.target_kpi not in {each.code for each in catalogue}:
            found.append(
                FieldError(pointer="/target_kpi", detail="No KPI with this code.", code="unknown_kpi")
            )
    return found


async def register_change(session: AsyncSession, context: WorkspaceContext, body: ChangeCreate) -> Answer:
    errors = _times(body, datetime.now(UTC)) + await _unknown(session, body)
    if not body.summary.strip():
        errors.append(FieldError(pointer="/summary", detail="can't be empty"))
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    change_id = uuid7()
    new = NewChange(
        change_id,
        body.summary.strip(),
        body.cell_ids,
        body.rollback,
        body.status,
        body.planned_at,
        body.done_at,
        body.window_days,
        body.ticket_ref,
        body.target_kpi,
    )
    await repository.insert(session, new)
    detail: dict[str, object] = {"status": body.status, "cells": len(body.cell_ids)}
    if body.done_at is not None:
        due = body.done_at + timedelta(days=body.window_days)
        detail["job_id"] = await repository.schedule(
            session, VERIFY, {"change_id": str(change_id)}, f"verify:{change_id}", due
        )
    await verifications.audit(session, "change.registered", change_id, detail)
    row = await repository.get(session, change_id)
    if row is None:
        raise ProblemError(VALIDATION)
    look = await views.lookups(session, [row])
    return Answer(201, views.detail_view(row, look, []))


# Registering a change: the form checked against the workspace, the row, its verdict job and the audit event.
