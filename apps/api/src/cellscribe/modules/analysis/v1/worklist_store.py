from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer, Text, Uuid

from cellscribe.modules.analysis.results.issue_repository import DAY_BASE
from cellscribe.modules.analysis.v1.worklist_filters import Plan

PICKED = (
    ", picked AS (SELECT b.id, b.run_id, b.cell_id, b.slot, b.day, b.impact, b.severity, b.group_id, "
    "b.value, b.baseline, b.band_low, b.band_high, b.gap, b.not_enough_data, b.failed, b.users, "
    "c.code AS cause_code, c.family AS cause_family, c.probability, COALESCE(s.state, 'new') AS state, "
    "s.owner_id, COALESCE(s.version, 1) AS version "
    "FROM base b LEFT JOIN analysis.cause c ON c.workspace_id = b.workspace_id AND c.issue_id = b.id "
    "AND c.rank = 1 LEFT JOIN workflow.issue_state s ON s.workspace_id = b.workspace_id "
    "AND s.issue_id = b.id WHERE COALESCE(s.state, 'new') <> 'dismissed' "
    "AND (CAST(:cells AS integer[]) IS NULL OR b.cell_id = ANY(CAST(:cells AS integer[]))) "
    "AND (CAST(:sev AS text[]) IS NULL OR b.severity = ANY(CAST(:sev AS text[]))) "
    "AND (CAST(:slot AS integer) IS NULL OR b.slot = :slot) "
    "AND (CAST(:causes AS text[]) IS NULL OR c.code = ANY(CAST(:causes AS text[]))) "
    "AND (CAST(:sig AS uuid) IS NULL OR c.signature_id = CAST(:sig AS uuid))) "
    "SELECT * FROM picked ORDER BY impact DESC, id LIMIT 20000"
)
GROUPS = text(
    "SELECT id, name, severity, started_on, ended_on, cell_count, site_count, family, confidence_pct, "
    "cause_code FROM analysis.episode_group WHERE workspace_id = core.current_workspace() "
    "AND id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
DAYS = text(
    "SELECT DISTINCT day FROM analysis.run WHERE workspace_id = core.current_workspace() AND state = 'done' "
    "AND superseded_by IS NULL ORDER BY day DESC LIMIT 28"
)


async def picked(session: AsyncSession, day: date, plan: Plan) -> Sequence[RowMapping]:
    statement = text(DAY_BASE + PICKED).bindparams(
        bindparam("cells", type_=ARRAY(Integer())),
        bindparam("sev", type_=ARRAY(Text())),
        bindparam("causes", type_=ARRAY(Text())),
        bindparam("slot", type_=Integer()),
    )
    values = {
        "day": day,
        "cells": plan.cells,
        "sev": plan.severities,
        "slot": plan.slot,
        "causes": plan.causes,
        "sig": plan.signature,
    }
    return (await session.execute(statement, values)).mappings().all()


async def groups_by_id(session: AsyncSession, ids: Sequence[UUID]) -> dict[UUID, RowMapping]:
    rows = (await session.execute(GROUPS, {"ids": list(ids)})).mappings().all()
    return {each["id"]: each for each in rows}


async def analysed_days(session: AsyncSession) -> list[date]:
    return [each for each in await session.scalars(DAYS) if isinstance(each, date)]


# The worklist's queries: the day's issues that pass the filters, the episode groups and the analysed days.
