import json
import time
from dataclasses import dataclass, field
from typing import Any

import httpx2
import jwt
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from jwt.algorithms import ECAlgorithm, RSAAlgorithm

from cellscribe.core.identity.settings import IdentitySettings

ISSUER = "http://localhost:8180/realms/cellscribe"
JWKS_URL = f"{ISSUER}/protocol/openid-connect/certs"
AUDIENCE = "cellscribe-api"
WEB_CLIENT = "cellscribe-web"

SETTINGS = IdentitySettings(
    issuer=ISSUER,
    jwks_url=JWKS_URL,
    audience=AUDIENCE,
    allowed_clients=(WEB_CLIENT, "cellscribe-field"),
    leeway_seconds=30,
    jwks_cache_seconds=300,
    mfa_acr_values=("mfa",),
    platform_providers=("cellscribe-google",),
)


@dataclass
class SigningKey:
    kid: str
    algorithm: str
    private: Any

    def public_jwk(self) -> dict[str, Any]:
        coder = RSAAlgorithm if self.algorithm == "RS256" else ECAlgorithm
        found: dict[str, Any] = json.loads(coder.to_jwk(self.private.public_key()))
        return {**found, "kid": self.kid, "alg": self.algorithm, "use": "sig"}


def rsa_key(kid: str = "rsa-1") -> SigningKey:
    return SigningKey(kid, "RS256", rsa.generate_private_key(public_exponent=65537, key_size=2048))


def ec_key(kid: str = "ec-1") -> SigningKey:
    return SigningKey(kid, "ES256", ec.generate_private_key(ec.SECP256R1()))


def claims(**changes: Any) -> dict[str, Any]:
    now = int(time.time())
    base: dict[str, Any] = {
        "iss": ISSUER,
        "aud": [AUDIENCE, "account"],
        "azp": WEB_CLIENT,
        "sub": "subject-1",
        "email": "person@example.com",
        "email_verified": True,
        "name": "Test Person",
        "iat": now,
        "exp": now + 300,
        "auth_time": now - 60,
        "acr": "mfa",
    }
    base.update(changes)
    return {name: value for name, value in base.items() if value is not None}


def mint(key: SigningKey, payload: dict[str, Any] | None = None, **headers: Any) -> str:
    header = {"kid": key.kid, "typ": "JWT", **headers}
    return jwt.encode(payload or claims(), key.private, algorithm=key.algorithm, headers=header)


@dataclass
class KeyServer:
    keys: list[SigningKey]
    calls: int = 0
    failing: bool = False
    seen: list[str] = field(default_factory=list)

    def handle(self, request: httpx2.Request) -> httpx2.Response:
        self.calls += 1
        self.seen.append(str(request.url))
        if self.failing:
            return httpx2.Response(503)
        return httpx2.Response(200, json={"keys": [key.public_jwk() for key in self.keys]})

    def transport(self) -> httpx2.MockTransport:
        return httpx2.MockTransport(self.handle)


class Clock:
    def __init__(self) -> None:
        self.now = 1_000.0

    def __call__(self) -> float:
        return self.now

    def advance(self, seconds: float) -> None:
        self.now += seconds


# Test keys, tokens minted with them, a mocked key set server and a clock the tests move by hand.
