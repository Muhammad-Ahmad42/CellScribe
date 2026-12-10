from collections.abc import Iterator
from typing import Annotated

import pytest
from fastapi import APIRouter, Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import create_async_engine

from cellscribe.core.access.runtime import build_runtime
from cellscribe.core.access.signed_in import identity
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.identity.invitation_trust import may_accept_invitation_by_email
from cellscribe.tests.tokens import SETTINGS, KeyServer, claims, mint, rsa_key

KEY = rsa_key()
routes = APIRouter(prefix="/who")


@routes.get("")
async def who(found: Annotated[IdentityClaims, Depends(identity)]) -> str:
    return found.subject


@pytest.fixture
def signed(app: FastAPI) -> Iterator[TestClient]:
    engine = create_async_engine("postgresql+psycopg://nobody@127.0.0.1:1/none")
    app.state.runtime = build_runtime(SETTINGS, engine, KeyServer([KEY]).transport())
    app.include_router(routes)
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client


@pytest.mark.parametrize(
    "authorization",
    [
        None,
        "Basic abc",
        "Bearer",
        "Bearer a.b",
        "Bearer a.b.c",
        f"Bearer {mint(KEY, claims(azp='admin-cli'))}",
    ],
)
def test_a_refused_token_is_one_plain_401(signed: TestClient, authorization: str | None) -> None:
    headers = {"Authorization": authorization} if authorization else {}
    response = signed.get("/who", headers=headers)
    body = response.json()
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert body["type"] == "/problems/unauthenticated"
    assert "detail" not in body


def test_a_valid_token_reaches_the_route(signed: TestClient) -> None:
    response = signed.get("/who", headers={"Authorization": f"Bearer {mint(KEY)}"})
    assert (response.status_code, response.json()) == (200, "subject-1")


def claims_with(**changes: object) -> IdentityClaims:
    base: dict[str, object] = {
        "issuer": SETTINGS.issuer,
        "subject": "s",
        "client": "cellscribe-web",
        "email": "a@example.com",
        "email_verified": True,
        "name": None,
        "auth_time": None,
        "acr": None,
        "amr": (),
        "identity_provider": None,
    }
    return IdentityClaims.model_validate({**base, **changes})


@pytest.mark.parametrize(
    ("changes", "trusted"),
    [
        ({}, True),
        ({"identity_provider": "cellscribe-google"}, True),
        ({"identity_provider": "tenant-entra"}, False),
        ({"email_verified": False}, False),
        ({"issuer": "http://localhost:8180/realms/other"}, False),
    ],
)
def test_a_verified_email_is_trusted_only_from_platform_providers(
    changes: dict[str, object], trusted: bool
) -> None:
    assert may_accept_invitation_by_email(claims_with(**changes), SETTINGS) is trusted


# The bearer step: every refusal is one 401 with a Bearer challenge; B102's trust rule for a verified email.
