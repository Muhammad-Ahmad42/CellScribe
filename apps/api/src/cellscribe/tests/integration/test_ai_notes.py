import asyncio
import json
from contextlib import AbstractAsyncContextManager
from datetime import timedelta
from decimal import Decimal
from typing import cast
from uuid import UUID

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch
from cellscribe.core.problems import ProblemError
from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelReply, ModelRequest
from cellscribe.modules.ai import service
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime, ModelRuntime
from cellscribe.modules.ai.notes.decision import DecisionCheck
from cellscribe.modules.ai.schemas import Note, NoteUpdate
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.analysis_tools import (
    Scene,
    build_scene,
    drain,
    enqueue_handover,
    one,
    runs_of,
    today,
)
from cellscribe.tests.integration.harness import Database, sessions

pytestmark = pytest.mark.integration
DAY = today() - timedelta(days=2)
CAPS = frozenset({Capability.NOTES_READ, Capability.NOTES_EDIT, Capability.NOTES_APPROVE})
BAD = '{"segments": [{"kind": "text", "text": "see http://x.io"}]}'


class Gateway:
    provider = "scripted"
    model = "m"

    def __init__(self, mode: str) -> None:
        self.mode = mode
        self.calls = 0

    async def complete(self, request: ModelRequest) -> ModelReply:
        self.calls += 1
        good = self.mode == "good" or (self.mode == "retry" and "refused because" in request.prompt)
        if not good:
            return ModelReply(BAD, 100, 20, "m", None, 5)
        data = request.prompt.split("<<<DATA\n")[1].split("\nDATA>>>")[0]
        key = json.loads(data)["facts"][0]["key"]
        parts = [{"kind": "text", "text": "The value is "}, {"kind": "figure", "fact_key": key}]
        return ModelReply(json.dumps({"segments": parts}), 100, 20, "m", None, 5)


class Fixed(LazyRuntime):
    def __init__(self, runtime: ModelRuntime) -> None:
        super().__init__({})
        self._runtime = runtime


def run_notes(database: Database, mode: str) -> tuple[Scene, Gateway]:
    scene = build_scene(database, [DAY], {DAY: [0, 1, 2]})
    gateway = Gateway(mode)
    settings = ModelSettings(
        mode="scripted",
        primary="m",
        prices={"m": Price(input=Decimal(1), output=Decimal(1))},
        currency="USD",
    )
    enqueue_handover(database, scene, DAY)
    drain(database, services={MODEL_SERVICE: Fixed(ModelRuntime(gateway, settings))})
    return scene, gateway


def first_note(database: Database, scene: Scene) -> tuple[UUID, int]:
    rows = one(
        database,
        "SELECT id, version FROM ai.note WHERE workspace_id = %s AND state = 'waiting' ORDER BY created_at",
        (scene.workspace,),
    )
    return rows[0][0], rows[0][1]


def test_notes_a_model_note_is_written_checked_and_the_run_ends_done(database: Database) -> None:
    scene, gateway = run_notes(database, "good")
    assert gateway.calls > 0
    (run,) = runs_of(database, scene.workspace)
    assert run[2] == "done"
    kinds = one(
        database,
        "SELECT v.written_kind, c.passed FROM ai.note n JOIN ai.note_version v ON v.note_id = n.id "
        "JOIN ai.number_check c ON c.note_id = n.id AND c.version = v.version WHERE n.workspace_id = %s",
        (scene.workspace,),
    )
    assert kinds
    assert all(row == ("model", True) for row in kinds)
    jobs = one(
        database,
        "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'approval_request'",
        (scene.workspace,),
    )
    assert jobs[0][0] == len(kinds)
    audited = one(
        database, "SELECT DISTINCT action FROM audit.event WHERE workspace_id = %s", (scene.workspace,)
    )
    assert ("note.written",) in audited


def test_notes_a_bad_output_is_retried_once_then_the_template_stands_in(database: Database) -> None:
    retried, gateway = run_notes(database, "retry")
    kinds = one(
        database,
        "SELECT DISTINCT written_kind FROM ai.note_version WHERE workspace_id = %s",
        (retried.workspace,),
    )
    assert kinds == [("model",)]
    assert gateway.calls % 2 == 0
    template, _ = run_notes(database, "bad")
    found = one(
        database,
        "SELECT DISTINCT written_kind FROM ai.note_version WHERE workspace_id = %s",
        (template.workspace,),
    )
    assert found == [("fallback",)]
    warned = one(
        database,
        "SELECT warnings FROM analysis.run_step WHERE workspace_id = %s AND key = 'check_numbers'",
        (template.workspace,),
    )
    assert warned[0][0][0]["code"] == "template_notes"


def edit(
    database: Database, scene: Scene, note: UUID, change: NoteUpdate, match: IfMatch
) -> Note | ProblemError:
    async def scenario() -> Note | ProblemError:
        async with sessions(database) as pool:
            context = WorkspaceCtx(pool, scene.workspace, editor(database))
            try:
                return await service.update_note(cast(WorkspaceContext, context), note, change, match)
            except ProblemError as problem:
                return problem

    return asyncio.run(scenario())


class WorkspaceCtx:
    def __init__(self, pool: async_sessionmaker[AsyncSession], workspace: UUID, user: UUID) -> None:
        self.pool, self.workspace, self.user_id, self.capabilities = pool, workspace, user, CAPS

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.pool, workspace_id=self.workspace, user_id=self.user_id)


def editor(database: Database) -> UUID:
    with database.admin() as admin:
        return seed.user(admin)


def test_notes_an_edit_holds_an_unmatched_figure_and_stale_or_decided_notes_refuse(
    database: Database,
) -> None:
    scene, _ = run_notes(database, "good")
    note, version = first_note(database, scene)
    held = edit(
        database,
        scene,
        note,
        NoteUpdate(text="It fell to 42.4242% today."),
        IfMatch(False, frozenset({version})),
    )
    assert isinstance(held, Note)
    assert held.number_check.mismatches
    assert "approve" not in held.allowed_actions
    stale = edit(database, scene, note, NoteUpdate(text="Fine words."), IfMatch(False, frozenset({version})))
    assert isinstance(stale, ProblemError)
    assert stale.kind.status == 412
    row = one(
        database, "SELECT content_hash FROM ai.note_version WHERE note_id = %s ORDER BY version DESC", (note,)
    )
    assert row

    async def decide() -> tuple[DecisionCheck, DecisionCheck]:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=scene.workspace, user_id=None) as s,
        ):
            wrong = await service.check_decision(s, note, "sha256:nope")
            blocked = await service.check_decision(s, note, row[0][0])
            return wrong, blocked

    wrong, blocked = asyncio.run(decide())
    assert (wrong.reason, blocked.reason) == ("content_changed", "figure_held")


def test_notes_a_decided_note_answers_409(database: Database) -> None:
    scene, _ = run_notes(database, "good")
    note, version = first_note(database, scene)
    digest = one(database, "SELECT content_hash FROM ai.note_version WHERE note_id = %s", (note,))[0][0]
    payload = {"note_id": str(note), "outcome": "approved", "content_hash": digest, "approval_id": str(note)}

    async def decide() -> DecisionCheck:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=scene.workspace, user_id=None) as s,
        ):
            assert (await service.check_decision(s, note, digest)).ok
            return await service.apply_decision(s, payload)

    assert asyncio.run(decide()).ok
    after = edit(
        database, scene, note, NoteUpdate(text="Late words."), IfMatch(False, frozenset({version + 1}))
    )
    assert isinstance(after, ProblemError)
    assert after.kind.status == 409


# Notes tests: a scripted model's note, retry then template, held edits, stale and decided refusals.
