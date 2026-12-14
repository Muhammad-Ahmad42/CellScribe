import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import SecretStr, ValidationError
from starlette.datastructures import Headers

from cellscribe.modules.intake.hook.settings import HookSettings, load_hook_settings
from cellscribe.modules.intake.hook.signature import Signed, is_valid, read_signed

VECTORS = Path(__file__).resolve().parents[5] / "apps" / "mail-edge" / "test" / "signature-vectors.json"
FILE = json.loads(VECTORS.read_text(encoding="utf-8"))
SECRET = FILE["key"]
CASES: list[dict[str, Any]] = FILE["vectors"]
OTHER = "another-secret-that-is-long-enough-0123456789"


def settings(key_id: str, secret: str = SECRET, previous: tuple[str, str] = ("", "")) -> HookSettings:
    return HookSettings(
        key_id=key_id,
        secret=SecretStr(secret),
        previous_key_id=previous[0],
        previous_secret=SecretStr(previous[1]),
        workspace_limit=5,
        recipient_limit=5,
        window_seconds=3600,
    )


def headers_for(vector: dict[str, Any], **changed: str) -> Headers:
    values = {
        "cellscribe-timestamp": vector["timestamp"],
        "cellscribe-key-id": vector["key_id"],
        "cellscribe-envelope-from": vector["envelope_from"],
        "cellscribe-envelope-to": vector["envelope_to"],
        "cellscribe-auth-results": vector["auth_results"],
        "cellscribe-signature": vector["signature"],
    }
    values.update({name.replace("_", "-"): value for name, value in changed.items()})
    return Headers(raw=[(name.encode(), value.encode("latin-1")) for name, value in values.items()])


def accepted(
    vector: dict[str, Any], body: bytes | None = None, now: float | None = None, **changed: str
) -> bool:
    signed = read_signed(headers_for(vector, **changed))
    when = float(vector["timestamp"]) if now is None else now
    return is_valid(
        signed, vector["body"].encode() if body is None else body, settings(vector["key_id"]), when
    )


@pytest.mark.parametrize("vector", CASES, ids=[case["name"] for case in CASES])
def test_each_known_answer_is_accepted_at_its_own_timestamp(vector: dict[str, Any]) -> None:
    assert accepted(vector)
    assert accepted(vector, now=float(vector["timestamp"]) + 300)
    assert accepted(vector, now=float(vector["timestamp"]) - 300)


@pytest.mark.parametrize("vector", CASES, ids=[case["name"] for case in CASES])
def test_every_one_line_tamper_is_refused(vector: dict[str, Any]) -> None:
    assert not accepted(vector, body=vector["body"].encode() + b"x")
    assert not accepted(vector, cellscribe_envelope_from=vector["envelope_from"] + "a")
    assert not accepted(vector, cellscribe_envelope_to=vector["envelope_to"] + "a")
    assert not accepted(vector, cellscribe_auth_results=vector["auth_results"] + "a")
    assert not accepted(vector, cellscribe_timestamp=str(int(vector["timestamp"]) + 1))
    assert not accepted(vector, cellscribe_signature="v1=" + "0" * 64)
    assert not accepted(vector, cellscribe_signature=vector["signature"].upper())
    assert not accepted(vector, cellscribe_key_id="edge-2026-12")


def test_the_window_is_300_seconds_either_way() -> None:
    vector = CASES[0]
    stamp = float(vector["timestamp"])
    assert not accepted(vector, now=stamp + 301)
    assert not accepted(vector, now=stamp - 301)


def test_a_missing_or_repeated_signed_header_is_refused() -> None:
    vector = CASES[0]
    whole = headers_for(vector)
    for name in ("cellscribe-envelope-from", "cellscribe-auth-results", "cellscribe-signature"):
        kept = [(key, value) for key, value in whole.raw if key.decode() != name]
        assert read_signed(Headers(raw=kept)) is None
    doubled = Headers(raw=[*whole.raw, (b"cellscribe-key-id", b"edge-2026-11")])
    assert read_signed(doubled) is None


def test_empty_envelope_from_and_results_are_read_as_empty_strings() -> None:
    vector = next(case for case in CASES if case["envelope_from"] == "")
    signed = read_signed(headers_for(vector))
    assert isinstance(signed, Signed)
    assert (signed.envelope_from, signed.auth_results) == ("", "")


def test_a_malformed_timestamp_or_key_id_is_refused() -> None:
    vector = CASES[0]
    for stamp in ("179497152", "17949715200", "17949715\xb20", " 1794971520"):
        assert read_signed(headers_for(vector, cellscribe_timestamp=stamp)) is None
    assert read_signed(headers_for(vector, cellscribe_key_id="Edge")) is None


def test_the_previous_key_works_during_rotation_and_a_removed_key_fails() -> None:
    vector = CASES[0]
    signed = read_signed(headers_for(vector))
    now = float(vector["timestamp"])
    body = vector["body"].encode()
    rotated = settings("edge-2026-12", OTHER, (vector["key_id"], SECRET))
    assert is_valid(signed, body, rotated, now)
    removed = settings("edge-2026-12", OTHER)
    assert not is_valid(signed, body, removed, now)


def test_settings_refuse_short_secrets_and_half_a_previous_key() -> None:
    base: dict[str, object] = {
        "key_id": "a",
        "secret": "x" * 32,
        "previous_key_id": "",
        "previous_secret": "",
    }
    base.update({"workspace_limit": 1, "recipient_limit": 1, "window_seconds": 60})
    assert HookSettings.model_validate(base)
    for change in (
        {"secret": "x" * 31},
        {"previous_key_id": "b"},
        {"previous_secret": "y" * 32},
        {"previous_key_id": "a", "previous_secret": "y" * 32},
        {"previous_key_id": "b", "previous_secret": "y" * 31},
    ):
        with pytest.raises(ValidationError):
            HookSettings.model_validate({**base, **change})


def test_settings_load_from_the_environment_with_an_empty_previous_key() -> None:
    environ = {
        "CELLSCRIBE_HOOK_KEY_ID": "edge-1",
        "CELLSCRIBE_HOOK_SECRET": "s" * 40,
        "CELLSCRIBE_HOOK_PREVIOUS_KEY_ID": "",
        "CELLSCRIBE_HOOK_PREVIOUS_SECRET": "",
        "CELLSCRIBE_HOOK_WORKSPACE_LIMIT": "100",
        "CELLSCRIBE_HOOK_RECIPIENT_LIMIT": "50",
        "CELLSCRIBE_HOOK_WINDOW_SECONDS": "3600",
    }
    loaded = load_hook_settings(environ)
    assert list(loaded.secrets_by_id()) == ["edge-1"]
    with pytest.raises(ValidationError):
        load_hook_settings({})


# The hook's signature and settings: the shared known-answer vectors, tampering, the window and rotation.
