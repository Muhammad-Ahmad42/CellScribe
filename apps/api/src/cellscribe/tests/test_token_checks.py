import asyncio
import base64
import hashlib
import hmac
import json
import time

import httpx2
import pytest
from cryptography.hazmat.primitives import serialization
from pydantic import ValidationError

from cellscribe.core.identity.claims import IdentityClaims, TokenRejectedError
from cellscribe.core.identity.key_cache import MIN_REFETCH_SECONDS, KeyCache
from cellscribe.core.identity.verify import MAX_TOKEN_BYTES, TokenVerifier
from cellscribe.tests.tokens import SETTINGS, Clock, KeyServer, claims, ec_key, mint, rsa_key


def verifier_for(server: KeyServer, clock: Clock | None = None) -> TokenVerifier:
    client = httpx2.AsyncClient(transport=server.transport())
    cache = KeyCache(SETTINGS.jwks_url, client, SETTINGS.jwks_cache_seconds, clock or Clock())
    return TokenVerifier(SETTINGS, cache)


def verify(verifier: TokenVerifier, token: str) -> IdentityClaims:
    return asyncio.run(verifier.verify(token))


def refused(verifier: TokenVerifier, token: str) -> str:
    with pytest.raises(TokenRejectedError) as caught:
        verify(verifier, token)
    return caught.value.reason


def segment(value: dict[str, object]) -> str:
    return base64.urlsafe_b64encode(json.dumps(value).encode()).rstrip(b"=").decode()


def unsigned(payload: dict[str, object], header: dict[str, object]) -> str:
    return f"{segment(header)}.{segment(payload)}."


def test_a_valid_rsa_token_gives_frozen_claims() -> None:
    key = rsa_key()
    found = verify(verifier_for(KeyServer([key])), mint(key))
    assert (found.subject, found.client, found.email_verified, found.amr) == (
        "subject-1",
        "cellscribe-web",
        True,
        (),
    )
    with pytest.raises(ValidationError, match="frozen"):
        found.__setattr__("subject", "other")


def test_a_valid_ec_token_is_accepted() -> None:
    key = ec_key()
    assert verify(verifier_for(KeyServer([key])), mint(key)).email == "person@example.com"


@pytest.mark.parametrize(
    ("changes", "reason"),
    [
        ({"exp": int(time.time()) - 120}, "ExpiredSignatureError"),
        ({"nbf": int(time.time()) + 120}, "ImmatureSignatureError"),
        ({"iat": int(time.time()) + 120}, "ImmatureSignatureError"),
        ({"iss": "http://localhost:8180/realms/other"}, "InvalidIssuerError"),
        ({"iss": "http://localhost:8180/realms/cellscribe/"}, "InvalidIssuerError"),
        ({"aud": "account"}, "InvalidAudienceError"),
        ({"azp": "admin-cli"}, "client not allowed"),
        ({"sub": None}, "MissingRequiredClaimError"),
        ({"email": None}, "claim email missing or not text"),
    ],
)
def test_bad_claims_are_refused(changes: dict[str, object], reason: str) -> None:
    key = rsa_key()
    assert refused(verifier_for(KeyServer([key])), mint(key, claims(**changes))) == reason


def test_leeway_accepts_a_token_just_expired() -> None:
    key = rsa_key()
    token = mint(key, claims(exp=int(time.time()) - 10))
    assert verify(verifier_for(KeyServer([key])), token).subject == "subject-1"


def test_alg_none_is_refused() -> None:
    token = unsigned(claims(), {"alg": "none", "kid": "rsa-1", "typ": "JWT"})
    assert refused(verifier_for(KeyServer([rsa_key()])), token).startswith("algorithm not allowed")


def test_hs256_signed_with_the_public_key_is_refused() -> None:
    key = rsa_key()
    public = key.private.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    )
    header = segment({"alg": "HS256", "kid": key.kid, "typ": "JWT"})
    signing_input = f"{header}.{segment(claims())}"
    signature = hmac.new(public, signing_input.encode(), hashlib.sha256).digest()
    forged = f"{signing_input}.{base64.urlsafe_b64encode(signature).rstrip(b'=').decode()}"
    assert refused(verifier_for(KeyServer([key])), forged) == "algorithm not allowed: 'HS256'"


def test_an_rs256_header_on_an_ec_key_is_refused() -> None:
    key, other = ec_key("shared"), rsa_key("shared")
    assert refused(verifier_for(KeyServer([key])), mint(other)) == "algorithm does not match the key"


def test_an_unknown_kid_refetches_once_per_interval() -> None:
    old, new = rsa_key("old"), rsa_key("new")
    server, clock = KeyServer([old]), Clock()
    verifier = verifier_for(server, clock)
    verify(verifier, mint(old))
    server.keys = [old, new]
    assert refused(verifier, mint(new)) == "unknown key id"
    clock.advance(MIN_REFETCH_SECONDS)
    assert verify(verifier, mint(new)).subject == "subject-1"
    assert server.calls == 2
    assert refused(verifier, mint(rsa_key("ghost"))) == "unknown key id"
    assert server.calls == 2


def test_a_rotated_key_is_used_after_the_cache_expires() -> None:
    old, new = rsa_key("old"), rsa_key("old")
    server, clock = KeyServer([old]), Clock()
    verifier = verifier_for(server, clock)
    verify(verifier, mint(old))
    server.keys = [new]
    clock.advance(SETTINGS.jwks_cache_seconds + 1)
    assert verify(verifier, mint(new)).subject == "subject-1"
    assert refused(verifier, mint(old)) == "InvalidSignatureError"


def test_stale_keys_serve_briefly_while_the_issuer_is_down() -> None:
    key = rsa_key()
    server, clock = KeyServer([key]), Clock()
    verifier = verifier_for(server, clock)
    verify(verifier, mint(key))
    server.failing = True
    clock.advance(SETTINGS.jwks_cache_seconds + 60)
    assert verify(verifier, mint(key)).subject == "subject-1"
    clock.advance(3_600)
    assert refused(verifier, mint(key)) == "unknown key id"


def test_key_headers_in_the_token_are_never_fetched() -> None:
    key = rsa_key()
    server = KeyServer([key])
    token = mint(key, jku="https://attacker.example/keys", x5u="https://attacker.example/cert")
    verify(verifier_for(server), token)
    assert server.seen == [SETTINGS.jwks_url]


def test_an_oversize_token_is_refused_before_any_fetch() -> None:
    key = rsa_key()
    server = KeyServer([key])
    token = mint(key, claims(padding="x" * MAX_TOKEN_BYTES))
    assert refused(verifier_for(server), token) == "malformed or oversize token"
    assert server.calls == 0


def test_an_odd_token_type_is_refused() -> None:
    key = rsa_key()
    assert refused(verifier_for(KeyServer([key])), mint(key, typ="Refresh")) == "unexpected token type"


# Token checks: algorithms, issuer, audience, times with leeway, client, subject, size and the key set cache.
