import pytest

from cellscribe.core.workspace_basics import Basics, workspace_basics
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.loads_tools import within
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration


def test_a_job_without_a_user_reads_its_workspace_values(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
        admin.execute(
            "UPDATE core.workspace SET time_zone = 'Asia/Karachi', "
            'settings = settings || \'{"data_health_threshold": 70, "stale_after_hours": 30}\' WHERE id = %s',
            (workspace,),
        )
    assert within(database, workspace, workspace_basics) == Basics("Asia/Karachi", 70, 30.0)


def test_missing_or_wrong_settings_fall_back_to_the_defaults(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
        admin.execute(
            "UPDATE core.workspace SET time_zone = 'Europe/Paris', "
            'settings = settings || \'{"data_health_threshold": "high"}\' WHERE id = %s',
            (workspace,),
        )
    assert within(database, workspace, workspace_basics) == Basics("Europe/Paris", 80, 26.0)


# Database tests for the workspace basics read: values inside a job, and the defaults.
