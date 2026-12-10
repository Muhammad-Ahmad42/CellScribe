from collections.abc import Iterator
from ipaddress import ip_network

import pytest
from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from cellscribe.core.config import Settings
from cellscribe.core.problems import FORBIDDEN, ProblemError
from cellscribe.main import create_app

probe = APIRouter(prefix="/probe")
TRUSTED = (ip_network("10.0.0.0/8"),)
FORWARDER = ("10.1.2.3", 50000)


class Body(BaseModel):
    kpis: list[int]


@probe.get("/forbidden")
async def forbidden() -> None:
    raise ProblemError(FORBIDDEN, "Needs the Reviewer role.")


@probe.get("/crash")
async def crash() -> None:
    raise RuntimeError("secret internals")


@probe.get("/limit")
async def limit(up_to: int) -> int:
    return up_to


@probe.post("/body")
async def body(payload: Body) -> int:
    return len(payload.kpis)


@pytest.fixture
def app() -> FastAPI:
    built = create_app(Settings(environment="test", docs_enabled=False, trusted_forwarders=TRUSTED))
    built.include_router(probe)
    return built


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client


# Shared fixtures: an app built for tests with probe routes that raise each kind of error.
