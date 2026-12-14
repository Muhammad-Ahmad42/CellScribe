from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.main import create_app
from cellscribe.modules.changes.router import router as changes_router
from cellscribe.modules.network.router import router as network_router
from cellscribe.tests.integration.access_app import loader_for, workspace_flag
from cellscribe.tests.integration.analysis_tools import Scene, build_scene, drain, enqueue_handover, today
from cellscribe.tests.integration.device_tools import v1_released
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import KEY, headers_for

DAY = today() - timedelta(days=2)
CHANGE_DAY = DAY - timedelta(days=3)
Headers = dict[str, str]


@dataclass(frozen=True)
class Rig:
    scene: Scene
    engineer: Headers
    viewer: Headers
    care: Headers
    outsider: Headers
    site: UUID

    @property
    def base(self) -> str:
        return f"/v1/workspaces/{self.scene.workspace}"


@contextmanager
def client_for(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(registry, "is_released", v1_released)
        app = create_app(Settings(environment="test", trusted_forwarders=()), loader_for(database, KEY))
        app.include_router(network_router)
        app.include_router(changes_router)
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found


def _topology(database: Database, scene: Scene) -> UUID:
    site, bare = uuid7(), uuid7()
    group = uuid7()
    with database.admin() as admin:
        ws = scene.workspace
        admin.execute(
            "INSERT INTO net.site (id, workspace_id, code, lat, lon) "
            "VALUES (%s, %s, '0412', 24.7136, 46.6753)",
            (site, ws),
        )
        admin.execute("INSERT INTO net.site (id, workspace_id, code) VALUES (%s, %s, '0999')", (bare, ws))
        for index, cell in enumerate(scene.cells):
            this = site if index < 3 else bare
            azimuth = index * 120 if index < 3 else None
            band = "n78" if index < 3 else "n41"
            admin.execute(
                "UPDATE net.cell SET site_id = %s, azimuth_deg = %s, band = %s WHERE id = %s",
                (this, azimuth, band, cell),
            )
        admin.execute(
            "INSERT INTO net.cell_group (id, workspace_id, kind, name) VALUES (%s, %s, 'region', 'North')",
            (group, ws),
        )
        for cell in scene.cells[:4]:
            admin.execute(
                "INSERT INTO net.group_member (workspace_id, group_id, cell_id) VALUES (%s, %s, %s)",
                (ws, group, cell),
            )
    return site


def build_rig(database: Database, bad: dict[date, list[int]], days: list[date]) -> Rig:
    scene = build_scene(database, days, bad)
    with database.admin() as admin:
        for name in ("web_workspace", "changes", "field"):
            workspace_flag(admin, scene.workspace, name, True)
    site = _topology(database, scene)
    other = new_workspace(database)
    return Rig(
        scene,
        headers_for(database, scene.workspace, "engineer")[0],
        headers_for(database, scene.workspace, "viewer")[0],
        headers_for(database, scene.workspace, "care_agent")[0],
        headers_for(database, other, "engineer")[0],
        site,
    )


def analyse_day(database: Database, rig: Rig, day: date) -> None:
    enqueue_handover(database, rig.scene, day)
    drain(database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE analysis.run SET state = 'done', finished_at = now() WHERE workspace_id = %s",
            (rig.scene.workspace,),
        )


# Helpers for the network and changes tests: the V1 tier, flags on, a site, a group and four kinds of caller.
