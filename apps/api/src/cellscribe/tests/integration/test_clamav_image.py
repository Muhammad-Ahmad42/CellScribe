import asyncio
import re
import time
from collections.abc import AsyncIterator, Iterator

import pytest
from testcontainers.core.container import DockerContainer
from testcontainers.core.docker_client import DockerClient

from cellscribe.integrations.scanner.clamd import ClamdScanner
from cellscribe.integrations.scanner.verdicts import ScanResult
from cellscribe.tests.fake_clamd import built_test_virus
from cellscribe.tests.integration.harness import COMPOSE_FILE

pytestmark = pytest.mark.integration

_IMAGE = re.compile(r"image:\s*(clamav/clamav:\S+@sha256:[0-9a-f]{64})")
CONFIG = COMPOSE_FILE.parent / "clamav" / "clamd.conf"
READY_SECONDS = 300


def pinned_clamav() -> str:
    found = _IMAGE.search(COMPOSE_FILE.read_text(encoding="utf-8"))
    if found is None:
        raise RuntimeError("the pinned ClamAV image is missing from infra/compose.yaml")
    return found.group(1)


def present(reference: str) -> bool:
    try:
        DockerClient().client.images.get(reference)
    except OSError:
        return False
    return True


async def one(data: bytes) -> AsyncIterator[bytes]:
    yield data


def scan(port: int, data: bytes) -> ScanResult:
    return asyncio.run(ClamdScanner("127.0.0.1", port, 60).scan(one(data)))


@pytest.fixture(scope="module")
def clamd_port() -> Iterator[int]:
    reference = pinned_clamav()
    if not present(reference):
        pytest.skip(f"{reference} is not present locally; the tests never pull it")
    container = (
        DockerContainer(reference)
        .with_env("CLAMAV_NO_FRESHCLAMD", "true")
        .with_volume_mapping(str(CONFIG), "/etc/clamav/clamd.conf", "ro")
        .with_exposed_ports(3310)
    )
    container.start()
    try:
        port = int(container.get_exposed_port(3310))
        deadline = time.monotonic() + READY_SECONDS
        while scan(port, b"ready?").verdict != "clean":
            if time.monotonic() > deadline:
                pytest.fail("clamd did not answer within five minutes")
            time.sleep(3)
        yield port
    finally:
        container.stop()


def test_the_real_clamd_passes_a_clean_file_and_finds_the_test_virus(clamd_port: int) -> None:
    assert scan(clamd_port, b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n").verdict == "clean"
    found = scan(clamd_port, built_test_virus())
    assert found.verdict == "infected"
    assert found.threat is not None
    assert "eicar" in found.threat.lower()


# The pinned ClamAV image, when present locally (never pulled), with the repository's clamd.conf.
