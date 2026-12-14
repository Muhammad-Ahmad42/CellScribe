from collections.abc import Iterator
from datetime import date, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.v1.router import router as engineer_router
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person, workspace_flag
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.results_tools import DAY, KEY, Stage, new_stage
from cellscribe.tests.tokens import claims, mint

CELL_DAY = (
    "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, flags) "
    "VALUES (%s, %s, %s, %s, %s::real[], 0)"
)


def engineer_client(database: Database) -> Iterator[TestClient]:
    patch = pytest.MonkeyPatch()
    opened = {Capability.ISSUES_TRIAGE, Capability.CELLS_READ}
    patch.setattr(registry, "EARLY_RELEASED", registry.EARLY_RELEASED | opened)
    app = access_app(database, KEY)
    app.include_router(engineer_router)
    try:
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found
    finally:
        patch.undo()


def url(stage: Stage, path: str) -> str:
    return f"/v1/workspaces/{stage.workspace}{path}"


def keyed(stage: Stage, **more: str) -> dict[str, str]:
    return {**stage.headers, "Idempotency-Key": uuid7().hex, **more}


def person_with(stage: Stage, role: str) -> tuple[dict[str, str], UUID]:
    user, subject, email = person(stage.admin)
    seed.member(stage.admin, stage.workspace, user, role)
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}, user


def open_stage(database: Database, admin: Admin, *, flag: bool = True) -> Stage:
    stage = new_stage(database, admin)
    workspace_flag(admin, stage.workspace, "web_workspace", flag)
    workspace_flag(admin, stage.workspace, "hourly_data", False)
    admin.execute(
        "UPDATE kpi.definition SET impact_unit = 'failed' WHERE workspace_id = %s AND slot = 1",
        (stage.workspace,),
    )
    return stage


def add_values(stage: Stage, cell: int, values: list[float], last: date = DAY) -> None:
    for offset, value in enumerate(reversed(values)):
        day = last - timedelta(days=offset)
        stamp = f"{day.isoformat()}T00:00:00+00:00"
        stage.admin.execute(CELL_DAY, (stage.workspace, cell, stamp, uuid7(), [value, value]))


# Helpers for the engineer-view tests: an app with the V1 router, a workspace with the flag on, daily values.
