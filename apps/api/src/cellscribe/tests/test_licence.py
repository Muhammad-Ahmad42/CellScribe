import importlib.util
import json
from datetime import UTC, datetime
from pathlib import Path
from types import ModuleType

import pytest

from cellscribe.core.licence import LicenceState, read_licence, verify_licence

TOOL = Path(__file__).resolve().parents[5] / "scripts" / "deploy" / "sign-licence.py"
NOW = datetime(2026, 12, 14, tzinfo=UTC)


def load_tool() -> ModuleType:
    spec = importlib.util.spec_from_file_location("sign_licence", TOOL)
    assert spec is not None
    assert spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def run_tool(monkeypatch: pytest.MonkeyPatch, *args: str) -> None:
    monkeypatch.setattr("sys.argv", ["sign-licence.py", *args])
    assert load_tool().main() == 0


@pytest.fixture
def issued(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> dict[str, Path]:
    run_tool(monkeypatch, "keygen", "--dir", str(tmp_path))
    return {
        "dir": tmp_path,
        "licence": tmp_path / "licence.json",
        "public": tmp_path / "licence-public.key",
    }


def sign(monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path], expires: str) -> None:
    run_tool(
        monkeypatch,
        "sign",
        "--key",
        str(issued["dir"] / "licence-signing.key"),
        "--licence-id",
        "L-1",
        "--customer",
        "Example Telecom",
        "--expires-at",
        expires,
        "--issued-at",
        "2026-01-01",
        "--limit",
        "workspaces=3",
        "--limit",
        "seats=25",
        "--feature",
        "self_hosted_model",
        "--out",
        str(issued["licence"]),
    )


def test_valid_licence_exposes_status_and_limits(
    monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path]
) -> None:
    sign(monkeypatch, issued, "2027-12-31")
    status = verify_licence(issued["licence"].read_bytes(), issued["public"].read_text(), NOW)
    assert status.state is LicenceState.VALID
    assert status.usable
    assert status.customer == "Example Telecom"
    assert status.limit("workspaces") == 3
    assert status.limit("seats") == 25
    assert status.limit("cells") is None
    assert status.features == ("self_hosted_model",)


def test_tampered_licence_is_invalid(monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path]) -> None:
    sign(monkeypatch, issued, "2027-12-31")
    document = json.loads(issued["licence"].read_text())
    document["payload"]["limits"]["seats"] = 9999
    status = verify_licence(json.dumps(document).encode(), issued["public"].read_text(), NOW)
    assert status.state is LicenceState.INVALID
    assert not status.usable
    assert status.limits == {}


def test_wrong_public_key_is_invalid(
    monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path], tmp_path_factory: pytest.TempPathFactory
) -> None:
    sign(monkeypatch, issued, "2027-12-31")
    other = tmp_path_factory.mktemp("other")
    run_tool(monkeypatch, "keygen", "--dir", str(other))
    status = verify_licence(issued["licence"].read_bytes(), (other / "licence-public.key").read_text(), NOW)
    assert status.state is LicenceState.INVALID


def test_expired_licence_is_reported_expired(
    monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path]
) -> None:
    sign(monkeypatch, issued, "2026-06-30")
    status = verify_licence(issued["licence"].read_bytes(), issued["public"].read_text(), NOW)
    assert status.state is LicenceState.EXPIRED
    assert not status.usable
    assert status.licence_id == "L-1"


def test_garbage_file_is_invalid(issued: dict[str, Path]) -> None:
    status = verify_licence(b"not json", issued["public"].read_text(), NOW)
    assert status.state is LicenceState.INVALID


def test_reads_the_file_named_in_the_environment(
    monkeypatch: pytest.MonkeyPatch, issued: dict[str, Path]
) -> None:
    sign(monkeypatch, issued, "2027-12-31")
    environ = {
        "CELLSCRIBE_LICENCE_PATH": str(issued["licence"]),
        "CELLSCRIBE_LICENCE_PUBLIC_KEY": issued["public"].read_text(),
    }
    assert read_licence(environ, NOW).state is LicenceState.VALID
    assert read_licence({}, NOW).state is LicenceState.MISSING
    missing = {**environ, "CELLSCRIBE_LICENCE_PATH": str(issued["dir"] / "absent.json")}
    assert read_licence(missing, NOW).state is LicenceState.MISSING
    assert read_licence({"CELLSCRIBE_LICENCE_PATH": environ["CELLSCRIBE_LICENCE_PATH"]}, NOW).state is (
        LicenceState.INVALID
    )


# Tests the licence check with licences from the real signing tool: valid, tampered, expired, misconfigured.
