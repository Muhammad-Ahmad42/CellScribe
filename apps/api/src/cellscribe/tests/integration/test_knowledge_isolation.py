from typing import Any
from uuid import UUID

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.knowledge import service
from cellscribe.tests.integration.analysis_tools import build_scene
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.knowledge_tools import DAY, gateway_with, member_of, with_context
from cellscribe.tests.integration.test_knowledge_flow import Setup, question_text

pytestmark = pytest.mark.integration
COUNTS = (
    "SELECT count(*) FROM ai.kb_document",
    "SELECT count(*) FROM ai.kb_chunk",
    "SELECT count(*) FROM ai.question",
)
INSERT = (
    "INSERT INTO ai.kb_document (id, workspace_id, title, kind, content_sha256) "
    "VALUES (gen_random_uuid(), :ws, 'Stray', 'other', '\\x00')"
)


def test_knowledge_a_document_a_chunk_and_a_question_are_invisible_to_another_workspace(
    database: Database,
) -> None:
    mine = Setup(database, gateway_with())
    document = UUID(mine.add()["document"]["id"])
    mine.jobs()
    question = mine.ask(question_text(mine))
    mine.jobs()
    other_scene = build_scene(database, [DAY])
    outsider = member_of(database, other_scene.workspace)

    async def listing(ctx: Any) -> Any:
        return await service.list_documents(ctx, mine.lazy, (None, None), (50, None))

    page = with_context(database, other_scene.workspace, outsider, listing)
    assert (page.data, page.total) == ([], 0)
    for work in (
        lambda ctx: service.list_citations(ctx, document),
        lambda ctx: service.get_answer(ctx, question),
    ):
        with pytest.raises(ProblemError) as hidden:
            with_context(database, other_scene.workspace, outsider, work)
        assert hidden.value.kind.status == 404
    seen = As(workspace=other_scene.workspace)
    assert [scalar(database, statement, None, seen) for statement in COUNTS] == [0, 0, 0]
    mine_seen = As(workspace=mine.scene.workspace)
    assert scalar(database, "SELECT count(*) FROM ai.kb_document", None, mine_seen) == 1
    assert refusal(run(database, INSERT, {"ws": mine.scene.workspace}, seen)) == "42501"


# The cross-workspace test of the knowledge tables: nothing is read and nothing is written across workspaces.
