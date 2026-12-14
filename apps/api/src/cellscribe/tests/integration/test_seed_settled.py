import uuid

import pytest

from cellscribe.modules.intake.load_repository import CHECKING_ELSEWHERE, WAITING
from cellscribe.tests.integration.seed_tools import EXPECTED, RAW, Loaded

pytestmark = pytest.mark.integration

WORKSPACE = EXPECTED["reads"]["workspace"]
SOURCE = RAW["sources"][0]["id"]
NEW_FILE = (
    "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, state, received_at) "
    "VALUES (%s, %s, %s, 'KPI_NEW.xlsx', 10, %s, 'received', now())"
)


def bound(query: object) -> str:
    return str(query).replace(":id", "%(id)s")


def test_a_new_upload_on_the_seeded_source_is_not_deferred_by_the_seed(loaded: Loaded) -> None:
    new = uuid.uuid4()
    with loaded.database.admin(loaded.name) as admin, admin.transaction(force_rollback=True):
        admin.execute("SELECT set_config('app.workspace_id', %s, true)", (WORKSPACE,))
        admin.execute(NEW_FILE, (new, WORKSPACE, SOURCE, uuid.uuid4().bytes * 2))
        waiting = admin.execute(bound(WAITING), {"id": new}).fetchone()
        checking = admin.execute(bound(CHECKING_ELSEWHERE), {"id": uuid.uuid4()}).fetchone()
    assert waiting == (False,)
    assert checking == (False,)


# After a fresh seed, F4's demo files and loads hold neither the source's order rule nor the analyse wait.
