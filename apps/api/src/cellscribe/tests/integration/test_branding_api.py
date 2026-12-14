import io
from collections.abc import AsyncIterable, Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from PIL import Image

from cellscribe.core.ids import uuid7
from cellscribe.integrations.scanner.verdicts import CLEAN, ScanResult, infected, not_checked
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import KEY, headers_for

pytestmark = pytest.mark.integration


class Scripted:
    def __init__(self) -> None:
        self.verdict: ScanResult = CLEAN

    async def scan(self, chunks: AsyncIterable[bytes]) -> ScanResult:
        async for _ in chunks:
            pass
        return self.verdict


@pytest.fixture(scope="module")
def scanner() -> Scripted:
    return Scripted()


@pytest.fixture(scope="module")
def client(
    database: Database, scanner: Scripted, tmp_path_factory: pytest.TempPathFactory
) -> Iterator[TestClient]:
    app = access_app(database, KEY)
    root = Path(tmp_path_factory.mktemp("logos"))
    app.state.storage = StorageRuntime(LocalStorage(root), LinkSigner(b"k" * 32))
    app.state.scanner = scanner
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def image(width: int, height: int, kind: str = "PNG") -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (width, height), (20, 120, 200)).save(out, format=kind)
    return out.getvalue()


def upload(client: TestClient, url: str, headers: dict[str, str], data: bytes, match: str) -> Response:
    sent = {**headers, "Idempotency-Key": uuid7().hex, "If-Match": match}
    return client.post(url, headers=sent, files={"logo": ("logo.bin", data, "image/png")})


AUDITED = [("branding.updated", "2"), ("branding.logo_set", "3"), ("branding.logo_removed", "4")]


def audit_rows(database: Database, workspace: UUID) -> list[tuple[str, str]]:
    with database.admin() as admin:
        events = admin.execute(
            "SELECT action, detail ->> 'version' FROM audit.event WHERE workspace_id = %s ORDER BY seq",
            (workspace,),
        ).fetchall()
    return [(str(action), str(version)) for action, version in events]


def test_the_name_and_logo_keep_their_versions_and_an_old_version_is_still_served(
    client: TestClient, database: Database
) -> None:
    workspace = new_workspace(database)
    headers, _ = headers_for(database, workspace, "workspace_admin")
    base = f"/v1/workspaces/{workspace}/branding"
    first = client.get(base, headers=headers)
    assert (first.json()["version"], first.headers["etag"], first.json()["logo"]) == (1, '"1"', None)
    renamed = client.patch(
        base,
        headers={**headers, "Idempotency-Key": uuid7().hex, "If-Match": '"1"'},
        json={"display_name": "North Telecom"},
    )
    assert (renamed.json()["display_name"], renamed.json()["version"]) == ("North Telecom", 2)
    stale = client.patch(
        base,
        headers={**headers, "Idempotency-Key": uuid7().hex, "If-Match": '"1"'},
        json={"display_name": "Other Name"},
    )
    assert stale.status_code == 412
    added = upload(client, f"{base}/logo", headers, image(600, 200, "JPEG"), '"2"')
    assert (added.status_code, added.json()["version"], added.json()["logo"]["media_type"]) == (
        200,
        3,
        "image/jpeg",
    )
    assert added.json()["logo_url"] == f"{base}/logo?version=3"
    removed = client.delete(f"{base}/logo", headers={**headers, "If-Match": '"3"'})
    assert (removed.json()["version"], removed.json()["logo"]) == (4, None)
    old = client.get(f"{base}/logo?version=3", headers=headers)
    assert (old.status_code, old.headers["content-type"], old.headers["cache-control"]) == (
        200,
        "image/png",
        "private, max-age=31536000, immutable",
    )
    assert Image.open(io.BytesIO(old.content)).height == 200
    assert client.get(f"{base}/logo", headers=headers).status_code == 404
    assert audit_rows(database, workspace) == AUDITED


def test_the_upload_refuses_by_content_size_dimensions_virus_and_a_scanner_that_is_down(
    client: TestClient, database: Database, scanner: Scripted
) -> None:
    workspace = new_workspace(database)
    headers, _ = headers_for(database, workspace, "workspace_admin")
    url = f"/v1/workspaces/{workspace}/branding/logo"
    assert (
        upload(client, url, headers, b"<svg xmlns='http://www.w3.org/2000/svg'/>", '"1"').status_code == 415
    )
    assert upload(client, url, headers, b"x" * 2_000_001, '"1"').status_code == 413
    assert upload(client, url, headers, image(30, 100_000), '"1"').status_code == 422
    assert upload(client, url, headers, image(200, 60), '"1"').status_code == 422
    scanner.verdict = infected("Eicar-Test-File")
    assert upload(client, url, headers, image(200, 100), '"1"').status_code == 422
    scanner.verdict = not_checked("unreachable")
    down = upload(client, url, headers, image(200, 100), '"1"')
    assert (down.status_code, down.headers["retry-after"]) == (503, "30")
    scanner.verdict = CLEAN
    reader, _ = headers_for(database, workspace, "viewer")
    assert upload(client, url, reader, image(200, 100), '"1"').status_code == 403


# The branding routes over a real database: versions, an old logo kept, and the upload's refusals.
