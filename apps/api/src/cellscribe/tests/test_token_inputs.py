import asyncio
import base64
import json
import logging
from typing import Any

import httpx2
import pytest

from cellscribe.core.identity.claims import TokenRejectedError
from cellscribe.core.identity.key_cache import KeyCache
from cellscribe.core.identity.key_set import KeySetError, parse_key_set
from cellscribe.core.identity.verify import TokenVerifier
from cellscribe.core.logs import JsonFormatter
from cellscribe.tests.tokens import SETTINGS, Clock, KeyServer, claims, ec_key, mint, rsa_key


def segment(value: object) -> str:
    return base64.urlsafe_b64encode(json.dumps(value).encode()).rstrip(b"=").decode()


def forged(header: dict[str, Any]) -> str:
    return f"{segment(header)}.{segment(claims())}.{segment('x')}"


def reason_for(token: str, server: KeyServer | None = None) -> str:
    keys = server or KeyServer([rsa_key()])
    client = httpx2.AsyncClient(transport=keys.transport())
    verifier = TokenVerifier(SETTINGS, KeyCache(SETTINGS.jwks_url, client, 300, Clock()))
    with pytest.raises(TokenRejectedError) as caught:
        asyncio.run(verifier.verify(token))
    return caught.value.reason


@pytest.mark.parametrize(
    ("header", "reason"),
    [
        ({"alg": ["RS256"], "kid": "rsa-1"}, "header alg is not text"),
        ({"alg": {"name": "RS256"}, "kid": "rsa-1"}, "header alg is not text"),
        ({"alg": "RS256", "kid": ["rsa-1"]}, "unreadable header"),
        ({"alg": "RS256", "kid": "rsa-1", "typ": ["JWT"]}, "header typ is not text"),
        ({"kid": "rsa-1"}, "algorithm not allowed: ''"),
    ],
)
def test_header_values_that_are_not_text_are_refused(header: dict[str, Any], reason: str) -> None:
    assert reason_for(forged(header)) == reason


def test_a_line_break_in_the_algorithm_stays_escaped_in_the_log() -> None:
    reason = reason_for(forged({"alg": "X\nFAKE ENTRY", "kid": "rsa-1"}))
    assert "\n" not in reason
    assert reason == "algorithm not allowed: 'X\\nFAKE ENTRY'"
    record = logging.LogRecord("cellscribe.identity", logging.INFO, "", 0, "refused: %s", ("a\nb",), None)
    line = JsonFormatter().format(record)
    assert "\n" not in line
    assert json.loads(line)["message"] == "refused: a\nb"


def test_a_numeric_string_expiry_is_refused() -> None:
    key = rsa_key()
    token = mint(key, claims(exp=str(int(claims()["exp"]))))
    assert reason_for(token, KeyServer([key])) == "claim exp is not a time"


def entry_set(*entries: dict[str, Any]) -> bytes:
    return json.dumps({"keys": list(entries)}).encode()


@pytest.mark.parametrize(
    "bad",
    [
        {**ec_key("mismatch").public_jwk(), "alg": "RS256"},
        {"kty": "oct", "k": "AAAA", "kid": "secret", "alg": "RS256"},
        {"kty": "RSA", "e": "AQAB", "kid": "no-n", "alg": "RS256"},
        {"kid": "no-kty", "alg": "RS256"},
    ],
)
def test_a_malformed_entry_is_skipped_and_the_rest_are_kept(bad: dict[str, Any]) -> None:
    good = rsa_key("good")
    assert set(parse_key_set(entry_set(bad, good.public_jwk()))) == {"good"}
    with pytest.raises(KeySetError):
        parse_key_set(entry_set(bad))


def test_a_deeply_nested_key_set_is_a_key_set_error() -> None:
    with pytest.raises(KeySetError, match="not JSON"):
        parse_key_set(b"[" * 30_000 + b"]" * 30_000)


def test_a_failing_refresh_never_reaches_the_request() -> None:
    key = rsa_key()

    def broken(request: httpx2.Request) -> httpx2.Response:
        raise RuntimeError("unexpected failure")

    client = httpx2.AsyncClient(transport=httpx2.MockTransport(broken))
    cache = KeyCache(SETTINGS.jwks_url, client, 300, Clock())
    assert asyncio.run(cache.key_for(key.kid)) is None


# Token inputs: header values of the wrong type, escaped reasons and log lines, malformed key set entries.
