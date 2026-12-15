import asyncio
import json
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.ports import AGENT_SERVICE, Ports
from cellscribe.modules.agent.ports_real import IntakeInbox
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.modules.analysis import service as analysis
from cellscribe.tests.integration.agent_tools import (
    ENQUEUE,
    FakePackets,
    RealApprovals,
    ScriptedRuntime,
    drain_others,
    registry,
    replies,
    set_autonomy,
)
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace, work_once
from cellscribe.tests.integration.quarantine_tools import FAILING, FileSpec, Spec, hold_message

pytestmark = pytest.mark.integration
CLASSIFIED = '{"email_type": "analysis_request", "confidence_pct": 95}'
KPI = '{"email_type": "kpi_report", "confidence_pct": 95}'
UNSURE = '{"email_type": "kpi_report", "confidence_pct": 41}'
COMPLAINT = '{"email_type": "complaint", "confidence_pct": 95}'
AUTONOMY = "UPDATE agent.setting SET autonomy = %s WHERE workspace_id = %s"
PLAN = '{"steps": [{"tool": "rank_worst_cells", "day": "2026-11-17", "limit": 3}]}'
RELEASE = "UPDATE intake.hold SET released_at = now() WHERE message_id = %s"
RUNS = (
    "SELECT count(*) FROM agent.agent_run WHERE message_id = %s "
    "AND outcome_code IS DISTINCT FROM 'loop_guard'"
)
FILES = "SELECT count(*) FROM intake.file WHERE workspace_id = %s"
LINKED = "SELECT count(*) FROM intake.attachment WHERE message_id = %s AND file_id IS NOT NULL"
INGESTS = "SELECT count(*) FROM core.job WHERE kind = 'ingest' AND workspace_id = %s"
OUTSIDE = "UPDATE agent.setting SET inside_domains = '{other.example}' WHERE workspace_id = %s"
ENVELOPE = (
    "UPDATE intake.mail_message SET auth = jsonb_set(auth, '{envelope_from}', to_jsonb(from_addr)) "
    "WHERE id = %s"
)
FLIP = "UPDATE intake.mail_message SET gate = 'pass' WHERE id = %s"


async def _nothing(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
    return []


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "rank_worst_cells", _nothing)


@pytest.fixture
def root(tmp_path: Path) -> Path:
    return tmp_path


def count(database: Database, query: str, value: UUID) -> int:
    with database.admin() as admin:
        row = admin.execute(query, (value,)).fetchone()
    assert row is not None
    return int(str(row[0]))


def start(database: Database, workspace: UUID, message: UUID, classified: str = CLASSIFIED) -> None:
    payload = json.dumps({"message_id": str(message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{message}"}, As(workspace=workspace))
    ports = Ports(IntakeInbox(), FakePackets(), RealApprovals())
    gateway = ScriptedGateway(replies(classified, PLAN), "m")
    services = {AGENT_SERVICE: ports, MODEL_SERVICE: ScriptedRuntime(gateway)}
    asyncio.run(work_once(database, registry(), "workspace", services))


def scene(database: Database, root: Path, spec: Spec, release: bool) -> tuple[UUID, UUID]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        held = hold_message(admin, root, workspace, spec)
        admin.execute(ENVELOPE, (held.message_id,))
        drain_others(admin, workspace)
        set_autonomy(admin, workspace, "advise", ["sender.example"])
        if release:
            admin.execute(RELEASE, (held.message_id,))
    return workspace, held.message_id


def test_a_message_that_passed_the_gate_starts_a_run(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(), False)
    with database.admin() as admin:
        admin.execute(FLIP, (message,))
    start(database, workspace, message)
    assert count(database, RUNS, message) == 1


def test_a_released_hold_that_passed_authentication_starts_a_run(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(), True)
    start(database, workspace, message)
    assert count(database, RUNS, message) == 1


def test_a_released_hold_that_failed_authentication_never_starts_a_run(
    database: Database, root: Path
) -> None:
    workspace, message = scene(database, root, Spec(auth=FAILING, reasons=("authentication_failed",)), True)
    start(database, workspace, message)
    assert count(database, RUNS, message) == 0


def test_a_hold_nobody_released_starts_nothing(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(), False)
    start(database, workspace, message)
    assert count(database, RUNS, message) == 0


def test_an_inside_senders_clean_kpi_file_goes_to_load_once(database: Database, root: Path) -> None:
    spec = Spec(files=(FileSpec(), FileSpec("bad.csv", verdict="too_large")))
    workspace, message = scene(database, root, spec, True)
    start(database, workspace, message, KPI)
    assert count(database, FILES, workspace) == 1
    assert count(database, LINKED, message) == 1
    assert count(database, INGESTS, workspace) == 1


def test_an_observe_workspace_loads_nothing(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(files=(FileSpec(),)), True)
    with database.admin() as admin:
        admin.execute(AUTONOMY, ("observe", workspace))
    start(database, workspace, message, KPI)
    assert count(database, FILES, workspace) == 0


def test_a_low_confidence_email_loads_nothing(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(files=(FileSpec(),)), True)
    start(database, workspace, message, UNSURE)
    assert count(database, FILES, workspace) == 0


def test_a_complaint_with_a_spreadsheet_loads_nothing(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(files=(FileSpec(),)), True)
    start(database, workspace, message, COMPLAINT)
    assert count(database, FILES, workspace) == 0


def test_an_unscanned_file_is_not_handed_over(database: Database, root: Path) -> None:
    spec = Spec(files=(FileSpec(scan="not_scanned", verdict="not_checked"),), reasons=("scan_unavailable",))
    workspace, message = scene(database, root, spec, False)
    with database.admin() as admin:
        admin.execute(FLIP, (message,))
    start(database, workspace, message, KPI)
    assert count(database, FILES, workspace) == 0


def test_an_outside_senders_file_is_not_handed_over(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(files=(FileSpec(),)), True)
    with database.admin() as admin:
        admin.execute(
            "UPDATE agent.setting SET inside_domains = '{other.example}' WHERE workspace_id = %s",
            (workspace,),
        )
    start(database, workspace, message, KPI)
    assert count(database, FILES, workspace) == 0


def test_another_workspace_sees_no_file_or_attachment_link(database: Database, root: Path) -> None:
    workspace, message = scene(database, root, Spec(files=(FileSpec(),)), True)
    start(database, workspace, message)
    other = new_workspace(database)
    assert count(database, FILES, other) == 0


# Agent intake tests: released holds, failed authentication, and mailed KPI files handed to load.
