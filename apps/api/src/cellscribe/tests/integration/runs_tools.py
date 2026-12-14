from collections.abc import Iterator
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any
from uuid import UUID, uuid4

import httpx2
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import Scene, build_scene, drain, today
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY, headers_for

DAY = today() - timedelta(days=2)
OTHER = today() - timedelta(days=3)


@dataclass(frozen=True)
class Rig:
    scene: Scene
    admin: dict[str, str]
    engineer: dict[str, str]
    viewer: dict[str, str]

    @property
    def base(self) -> str:
        return f"/v1/workspaces/{self.scene.workspace}"


def new_rig(
    database: Database, days: list[date] | None = None, bad: dict[date, list[int]] | None = None
) -> Rig:
    scene = build_scene(database, days or [DAY], bad)
    admin, _ = headers_for(database, scene.workspace, "workspace_admin")
    engineer, _ = headers_for(database, scene.workspace, "engineer")
    viewer, _ = headers_for(database, scene.workspace, "viewer")
    return Rig(scene, admin, engineer, viewer)


def new_client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def body(first: date = DAY, last: date | None = None, **changes: Any) -> dict[str, Any]:
    found: dict[str, Any] = {
        "first_day": first.isoformat(),
        "last_day": (last or first).isoformat(),
        "cells": {"kind": "all"},
        "excluded_cell_ids": [],
        "kpi_slots": None,
    }
    return {**found, **changes}


def start(
    client: TestClient, rig: Rig, request: dict[str, Any], key: str | None = None, who: str = "engineer"
) -> httpx2.Response:
    headers = {**getattr(rig, who), "Idempotency-Key": key or str(uuid4())}
    return client.post(f"{rig.base}/runs", json=request, headers=headers)


def started_ids(answer: httpx2.Response) -> list[UUID]:
    assert answer.status_code == 202, answer.text
    return [UUID(each["id"]) for each in answer.json()["runs"]]


def command(client: TestClient, rig: Rig, run: UUID, name: str, key: str | None = None) -> httpx2.Response:
    headers = {**rig.engineer, "Idempotency-Key": key or str(uuid4())}
    return client.post(f"{rig.base}/runs/{run}/{name}", headers=headers)


def read(client: TestClient, rig: Rig, run: UUID) -> httpx2.Response:
    return client.get(f"{rig.base}/runs/{run}", headers=rig.engineer)


def finished_run(client: TestClient, database: Database, rig: Rig, day: date = DAY) -> UUID:
    (run,) = started_ids(start(client, rig, body(day)))
    drain(database)
    return run


# Helpers for the runs API tests: a workspace with three roles, a client, request bodies and the five calls.
