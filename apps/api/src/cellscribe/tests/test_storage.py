import asyncio
from pathlib import Path
from typing import cast
from urllib.parse import parse_qs, urlsplit
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.config import Settings
from cellscribe.integrations.storage.content import content_disposition, content_type
from cellscribe.integrations.storage.interface import ObjectExistsError
from cellscribe.integrations.storage.keys import StorageKey, platform_key, workspace_key
from cellscribe.integrations.storage.links import LINK_SECONDS, LinkSigner, SignedLink
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.main import create_app

SECRET = bytes(range(32))
NOW = 1_800_000_000.0
TRAVERSALS = ["..", "../x", "a/b", ".hidden", "", "a\\b", "x\x00y", "%2e%2e", "é"]


class Clock:
    def __init__(self) -> None:
        self.now = NOW

    def __call__(self) -> float:
        return self.now


def test_keys_start_with_the_workspace_or_the_platform() -> None:
    workspace = uuid4()
    assert workspace_key(workspace, "files", "a.csv").value == f"{workspace}/files/a.csv"
    assert platform_key("audit-digests", "2026-12-10.json").workspace_id is None
    with pytest.raises(TypeError):
        workspace_key(cast(UUID, str(workspace)), "a.csv")
    for raw in ("files/a.csv", f"{workspace}", f"{str(workspace).upper()}/a", "platform/../x"):
        with pytest.raises(ValueError, match="key"):
            StorageKey(raw)


@pytest.mark.parametrize("part", TRAVERSALS)
def test_no_key_part_can_leave_its_prefix(part: str) -> None:
    with pytest.raises(ValueError, match="key part"):
        workspace_key(uuid4(), "files", part)


def test_the_local_driver_stays_in_its_root_and_writes_once(tmp_path: Path) -> None:
    storage, key = LocalStorage(tmp_path), workspace_key(uuid4(), "files", "a.csv")
    asyncio.run(storage.put(key, b"one"))
    with pytest.raises(ObjectExistsError):
        asyncio.run(storage.put(key, b"two"))
    assert asyncio.run(storage.get(key)) == b"one"
    asyncio.run(storage.put(key, b"two", overwrite=True))
    assert asyncio.run(storage.get(key)) == b"two"
    assert storage.path_for(key).is_relative_to(tmp_path)
    assert sorted(path.name for path in storage.path_for(key).parent.iterdir()) == ["a.csv"]


def test_a_link_is_bound_to_its_key_expiry_and_purpose() -> None:
    clock = Clock()
    signer = LinkSigner(SECRET, clock)
    key, other = workspace_key(uuid4(), "r.pdf"), workspace_key(uuid4(), "r.pdf")
    link = signer.sign(key, key.workspace_id)
    assert link.expires == int(NOW) + LINK_SECONDS
    sig = link.signature
    assert signer.verify(key.value, str(link.expires), "download", sig) == key
    assert signer.verify(other.value, str(link.expires), "download", sig) is None
    assert signer.verify(key.value, str(link.expires + 1), "download", sig) is None
    assert signer.verify(key.value, str(link.expires), "inline", sig) is None
    assert (
        signer.verify(key.value, str(link.expires), "download", sig[:-1] + ("1" if sig[-1] == "0" else "0"))
        is None
    )
    assert LinkSigner(bytes(32), clock).verify(key.value, str(link.expires), "download", sig) is None
    clock.now += LINK_SECONDS + 1
    assert signer.verify(key.value, str(link.expires), "download", sig) is None
    with pytest.raises(ValueError, match="32 bytes"):
        LinkSigner(b"short")


def test_served_files_get_a_safe_type_and_disposition() -> None:
    assert content_type("x.html") == "application/octet-stream"
    assert content_type("x.PDF") == "application/pdf"
    header = content_disposition('evil"; x=1.csv', "inline")
    assert header.startswith('attachment; filename="evil__ x_1.csv"')
    assert "filename*=UTF-8''evil%22%3B%20x%3D1.csv" in header
    assert content_disposition("logo.png", "inline").startswith("inline;")


@pytest.fixture
def served(tmp_path: Path) -> tuple[TestClient, LinkSigner, LocalStorage, Clock]:
    clock = Clock()
    runtime = StorageRuntime(LocalStorage(tmp_path), LinkSigner(SECRET, clock))
    app = create_app(Settings(environment="test", trusted_forwarders=()), storage=lambda: runtime)
    return TestClient(app, raise_server_exceptions=False), runtime.signer, LocalStorage(tmp_path), clock


def _query(link: SignedLink) -> dict[str, str]:
    return {name: values[0] for name, values in parse_qs(urlsplit(link.path()).query).items()}


def test_the_route_serves_a_valid_link_only(
    served: tuple[TestClient, LinkSigner, LocalStorage, Clock],
) -> None:
    client, signer, storage, clock = served
    key = workspace_key(uuid4(), "files", "KPI_18Nov.csv")
    asyncio.run(storage.put(key, b"cell,kpi\n"))
    link = signer.sign(key, key.workspace_id)
    answer = client.get(link.path())
    assert (answer.status_code, answer.content) == (200, b"cell,kpi\n")
    assert answer.headers["content-type"].startswith("text/csv")
    assert answer.headers["content-disposition"].startswith('attachment; filename="KPI_18Nov.csv"')
    assert answer.headers["x-content-type-options"] == "nosniff"
    assert "sandbox" in answer.headers["content-security-policy"]
    query = _query(link)
    other = workspace_key(uuid4(), "files", "KPI_18Nov.csv")
    for changed in ({"key": other.value}, {"sig": "0" * 64}, {"key": f"{key.value}/../x"}):
        assert client.get("/signed-files", params={**query, **changed}).status_code == 404
    clock.now += LINK_SECONDS + 1
    expired = client.get(link.path())
    assert (expired.status_code, expired.json()["type"]) == (404, "/problems/not-found")


@pytest.mark.parametrize("expires", ["\u00b2", "\u0661\u0667", "1e3", " 12", "+12", "0x1", "12\n"])
def test_an_expiry_that_is_not_ascii_digits_is_not_found(
    served: tuple[TestClient, LinkSigner, LocalStorage, Clock], expires: str
) -> None:
    client, signer, _, _ = served
    query = {
        **_query(signer.sign(key := workspace_key(uuid4(), "a.csv"), key.workspace_id)),
        "expires": expires,
    }
    answer = client.get("/signed-files", params=query)
    assert (answer.status_code, answer.json()["type"]) == (404, "/problems/not-found")


def test_the_route_is_unavailable_without_storage() -> None:
    app = create_app(Settings(environment="test", trusted_forwarders=()))
    with TestClient(app, raise_server_exceptions=False) as client:
        query = {"key": "platform/a.json", "expires": "1", "purpose": "download", "sig": "0"}
        assert client.get("/signed-files", params=query).status_code == 503


# Storage: keys by workspace, traversal refused, write-once local files, signed links and the serving route.
