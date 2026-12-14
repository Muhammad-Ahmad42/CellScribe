import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key()
DAY = date(2026, 11, 17)
RUN = (
    "INSERT INTO analysis.run (id, workspace_id, kind, scope_kind, day, scope, model_versions, state, "
    "cell_count, started_at, finished_at, superseded_by) VALUES (%s, %s, 'daily', %s, %s, %s, '{}', %s, 956, "
    "now() - %s::interval, now() - %s::interval, %s)"
)
ISSUE = (
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, value, baseline, impact, "
    "rank, severity, band_low, band_high, failed, attempts_missing, group_id, "
    "severity_reason, baseline_days, gap) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, 80, %s, %s, %s, 70, 90, 120, 'No counters in the source', %s, "
    "'long_episode', 28, 30)"
)
CAUSE = (
    "INSERT INTO analysis.cause (id, workspace_id, issue_id, rank, family, code, probability, signature_id, "
    "evidence) VALUES (%s, %s, %s, 1, 'transport', 'x2_link_fault', 0.82, %s, %s)"
)


@dataclass
class Stage:
    workspace: UUID
    cells: list[int]
    headers: dict[str, str]
    admin: Admin = field(repr=False)
    database: Database = field(repr=False)

    def member(self, role: str, workspace: UUID | None = None) -> dict[str, str]:
        user, subject, email = person(self.admin)
        seed.member(self.admin, workspace or self.workspace, user, role)
        return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def new_stage(database: Database, admin: Admin, role: str = "engineer") -> Stage:
    workspace = seed.workspace(admin, seed.organisation(admin))
    for slot, code, name in ((1, "pscell_sr", "PSCell change success"), (2, "x2_sr", "X2 setup success")):
        admin.execute(
            "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg) "
            "VALUES (%s, %s, %s, %s, '%%', 'higher', 'ratio')",
            (workspace, slot, code, name),
        )
    cells = []
    for index in range(4):
        row = admin.execute(
            "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
            "VALUES (%s, %s, 'NR', current_date, current_date) RETURNING id",
            (workspace, f"NR_{index}"),
        ).fetchone()
        assert row is not None
        cells.append(int(str(row[0])))
    stage = Stage(workspace, cells, {}, admin, database)
    stage.headers = stage.member(role)
    return stage


def add_run(stage: Stage, **opts: Any) -> UUID:
    run = uuid7()
    hours = int(opts.get("hours_ago", 2))
    stage.admin.execute(
        RUN,
        (
            run,
            stage.workspace,
            opts.get("scope_kind", "day"),
            opts.get("day", DAY),
            json.dumps(opts.get("scope") or {}),
            opts.get("state", "done"),
            f"{hours + 1} hours",
            f"{hours} hours",
            opts.get("superseded_by"),
        ),
    )
    return run


def add_issue(stage: Stage, run: UUID, cell: int, slot: int = 1, **opts: Any) -> UUID:
    found = uuid7()
    stage.admin.execute(
        ISSUE,
        (
            found,
            stage.workspace,
            run,
            cell,
            slot,
            opts.get("day", DAY),
            opts.get("value", 50.0),
            opts.get("impact", 100.0),
            opts.get("rank", 1),
            opts.get("severity", "major"),
            opts.get("group"),
        ),
    )
    return found


def add_cause(stage: Stage, issue: UUID, signature: UUID | None = None, evidence: object = None) -> None:
    stage.admin.execute(
        CAUSE,
        (uuid7(), stage.workspace, issue, signature, json.dumps(evidence or {"line": "Shared on ring R-12"})),
    )


def add_group(stage: Stage, run: UUID, name: str, severity: str, cells: int) -> UUID:
    found = uuid7()
    stage.admin.execute(
        "INSERT INTO analysis.episode_group (id, workspace_id, run_id, name, severity, started_on, "
        "cell_count, impact, family, site_count, confidence_pct, kpi_slots) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, 1, "
        "'transport', 3, 82, '{1}')",
        (found, stage.workspace, run, name, severity, DAY, cells),
    )
    return found


def add_signature(stage: Stage, code: str, family: str = "transport") -> UUID:
    found = uuid7()
    rule = json.dumps(
        {
            "all": [
                {"kpi": "pscell_sr", "op": "lt", "vs_normal": -10},
                {"kpi": "x2_sr", "op": "lt", "value": 95},
            ]
        }
    )
    stage.admin.execute(
        "INSERT INTO analysis.fault_signature (id, workspace_id, family, code, name, rule) "
        "VALUES (%s, %s, %s, %s, %s, %s)",
        (found, stage.workspace, family, code, f"Rule {code}", rule),
    )
    return found


def days_before(count: int) -> date:
    return DAY - timedelta(days=count)


# Helpers for the results tests: a workspace with KPIs, cells and a member, and run, issue and cause rows.
