from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.ids import uuid7
from cellscribe.core.releases import Release, flag_default
from cellscribe.integrations.mail.settings import MailSettings
from cellscribe.integrations.mail.smtp import SmtpSender
from cellscribe.modules.delivery.packs.service import request_pack
from cellscribe.tests.integration.analysis_tools import in_tx
from cellscribe.tests.integration.delivery_tools import DAY, Setup, drain, prepare, services
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for

OUTSIDE = "quality.desk@regulator.example"
THRESHOLDS = {1: 99.0, 2: 1.0}
NO_HASH = "sha256:" + "0" * 64


@dataclass(frozen=True)
class Rig:
    setup: Setup
    manager: dict[str, str]
    engineer: dict[str, str]
    list_id: UUID
    root: Path

    @property
    def base(self) -> str:
        return self.setup.base

    @property
    def workspace(self) -> UUID:
        return self.setup.scene.workspace

    def mutating(self, who: dict[str, str] | None = None) -> dict[str, str]:
        return {**(who or self.manager), "Idempotency-Key": str(uuid4())}


def v1_tier() -> Iterator[None]:
    patch = pytest.MonkeyPatch()
    patch.setattr(registry.workspace_capabilities, "__defaults__", (Release.V1,))
    patch.setattr(flag_default, "__defaults__", (Release.V1,))
    yield
    patch.undo()


def make_rig(database: Database, root: Path) -> Rig:
    setup = prepare(database, with_list=False)
    workspace, list_id = setup.scene.workspace, uuid7()
    with database.admin() as conn:
        for slot, target in THRESHOLDS.items():
            conn.execute(
                "UPDATE kpi.definition SET target = %s WHERE workspace_id = %s AND slot = %s",
                (target, workspace, slot),
            )
        conn.execute(
            "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status) "
            "VALUES (%s, %s, 'Regulator desk', 'external', 'approved')",
            (list_id, workspace),
        )
        conn.execute(
            "INSERT INTO delivery.recipient_list_member (list_id, workspace_id, address) VALUES (%s, %s, %s)",
            (list_id, workspace, OUTSIDE),
        )
    manager, _ = headers_for(database, workspace, "manager")
    engineer, _ = headers_for(database, workspace, "engineer")
    return Rig(setup, manager, engineer, list_id, root)


def build_pack(database: Database, rig: Rig, sender: object) -> UUID:
    made = in_tx(database, rig.workspace, lambda s: request_pack(s, DAY, DAY, rig.list_id))
    drain(database, services(rig.root, sender))
    return made


def read(client: TestClient, rig: Rig, pack: UUID) -> dict[str, Any]:
    found = client.get(f"{rig.base}/compliance-packs/{pack}", headers=rig.manager)
    assert found.status_code == 200, found.text
    return dict(found.json())


def submit(client: TestClient, rig: Rig, pack: UUID, digest: str) -> Any:
    path = f"{rig.base}/compliance-packs/{pack}/approval"
    return client.post(path, json={"content_hash": digest}, headers=rig.mutating())


def decide(client: TestClient, rig: Rig, approval: str, body: dict[str, str]) -> Any:
    return client.post(f"{rig.base}/approvals/{approval}/decision", json=body, headers=rig.mutating())


def smtp_sender(port: int) -> SmtpSender:
    settings = {
        "host": "127.0.0.1",
        "port": port,
        "security": "none",
        "sender": "reports@example.com",
        "web_address": "https://app.example.test",
    }
    return SmtpSender(MailSettings.model_validate(settings))


# Helpers for the pack and outside-send tests: a V1 tier, KPI thresholds, an outside list and the routes.
