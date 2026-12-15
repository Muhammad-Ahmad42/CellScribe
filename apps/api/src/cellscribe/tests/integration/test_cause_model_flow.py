from datetime import timedelta
from typing import Any
from uuid import UUID

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.engine.bayes import Model
from cellscribe.modules.analysis.store import model as store
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.analysis_tools import (
    Scene,
    build_scene,
    drain,
    enqueue_handover,
    in_tx,
    one,
    runs_of,
    today,
)
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

DAY = today() - timedelta(days=1)
RETRAIN = "SELECT core.enqueue_job('retrain', '{}'::jsonb, :d, NULL)"
LABEL = (
    "INSERT INTO ai.label (id, workspace_id, issue_id, cause_code, verdict, right_cause_code, labelled_by) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s)"
)
ISSUES = "SELECT id FROM analysis.issue WHERE workspace_id = %s ORDER BY rank, id"


def analysed(database: Database) -> tuple[Scene, list[UUID]]:
    scene = build_scene(database, [DAY], {DAY: [0, 1, 2]})
    in_tx(database, scene.workspace, catalogue.ensure_catalogue)
    enqueue_handover(database, scene, DAY)
    drain(database)
    assert runs_of(database, scene.workspace)[0][2] == "done"
    issues = [UUID(str(each[0])) for each in one(database, ISSUES, (scene.workspace,))]
    assert len(issues) >= 4
    return scene, issues


def label(database: Database, scene: Scene, issue: UUID, cause: str, verdict: tuple[str, str | None]) -> None:
    with database.admin() as admin:
        values = (uuid7(), scene.workspace, issue, cause, verdict[0], verdict[1], seed.user(admin))
        admin.execute(LABEL, values)


def retrain(database: Database, scene: Scene, key: str) -> None:
    scalar(database, RETRAIN, {"d": key}, As(workspace=scene.workspace))
    drain(database)


def saved(database: Database, scene: Scene) -> dict[str, Any]:
    rows = one(
        database,
        "SELECT model, labels FROM analysis.cause_model WHERE workspace_id = %s",
        (scene.workspace,),
    )
    assert len(rows) == 1
    return {"model": rows[0][0], "labels": rows[0][1]}


def retrained_events(database: Database, scene: Scene) -> int:
    rows = one(
        database,
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'model.cause_retrained'",
        (scene.workspace,),
    )
    return int(rows[0][0])


def test_rules_alone_answer_until_a_model_exists(database: Database) -> None:
    scene, _ = analysed(database)
    marked = one(
        database,
        "SELECT count(*) FROM analysis.cause WHERE workspace_id = %s AND evidence ? 'model'",
        (scene.workspace,),
    )
    assert marked[0][0] == 0


def test_a_retrain_counts_the_levels_of_each_decision_and_skips_when_nothing_is_new(
    database: Database,
) -> None:
    scene, issues = analysed(database)
    first, second = "missing_neighbour", "site_power_loss"
    for issue in issues[:3]:
        label(database, scene, issue, first, ("accepted", None))
    retrain(database, scene, "retrain:one")
    kept = saved(database, scene)
    assert kept["labels"] == 3
    assert kept["model"]["classes"] == {first: 3}
    assert kept["model"]["features"][first]["rrc_setup_sr"] == {"low": 3}
    assert retrained_events(database, scene) == 1
    retrain(database, scene, "retrain:two")
    assert retrained_events(database, scene) == 1
    label(database, scene, issues[3], first, ("rejected", second))
    retrain(database, scene, "retrain:three")
    again = saved(database, scene)
    assert again["labels"] == 4
    assert again["model"]["classes"] == {first: 3, second: 1}
    assert retrained_events(database, scene) == 2


READY = Model(
    40,
    {"missing_neighbour": 20, "site_power_loss": 20},
    {
        "missing_neighbour": {"rrc_setup_sr": {"low": 20}, "call_drop_rate": {"high": 20}},
        "site_power_loss": {"rrc_setup_sr": {"normal": 20}, "call_drop_rate": {"normal": 20}},
    },
)


def test_a_model_with_enough_labels_joins_the_rules_with_its_evidence(database: Database) -> None:
    scene = build_scene(database, [DAY], {DAY: [0, 1, 2]})

    async def work(session: AsyncSession) -> None:
        await catalogue.ensure_catalogue(session)
        await store.save(session, READY, None)

    in_tx(database, scene.workspace, work)
    enqueue_handover(database, scene, DAY)
    drain(database)
    top = one(
        database,
        "SELECT c.code, c.probability, c.evidence->'model' FROM analysis.cause c "
        "JOIN analysis.issue i ON i.workspace_id = c.workspace_id AND i.id = c.issue_id "
        "WHERE c.workspace_id = %s AND c.rank = 1",
        (scene.workspace,),
    )
    assert top
    for code, probability, seen in top:
        assert code == "missing_neighbour"
        assert probability > 0.4
        assert seen["labels"] == 20
        assert {"kpi": "rrc_setup_sr", "level": "low"} in seen["for"]


# The cause model end to end: retrain from labels, skip when unchanged, and join the rules once ready.
