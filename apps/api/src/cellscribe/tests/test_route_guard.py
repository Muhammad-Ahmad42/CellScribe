from typing import Annotated

import pytest
from fastapi import APIRouter, Depends, FastAPI

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.access.route_walk import (
    MissingFreshCheckError,
    api_routes,
    missing_fresh_checks,
    refuse_missing_fresh_checks,
)
from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.tests.integration.access_app import routes as access_routes

unguarded = APIRouter(prefix="/v1")


@unguarded.post("/workspaces/{ws}/api-keys")
async def make_key(context: Annotated[WorkspaceContext, Depends(require(Capability.API_KEYS_MANAGE))]) -> str:
    return "made"


@unguarded.get("/workspaces/{ws}/api-keys")
async def list_keys(
    context: Annotated[WorkspaceContext, Depends(require(Capability.API_KEYS_MANAGE))],
) -> str:
    return "listed"


@unguarded.delete("/organisations/{org}/members/{member}")
async def remove_member(
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.MEMBERS_MANAGE))],
) -> str:
    return "removed"


def test_every_mounted_write_route_declares_its_fresh_check(app: FastAPI) -> None:
    app.include_router(access_routes)
    paths = {route.path for route in api_routes(app.routes)}
    assert {"/v1/me", "/v1/workspaces/{ws}/support-grants"} <= paths
    assert missing_fresh_checks(app) == []


def test_the_guard_finds_a_write_route_that_skips_the_check(app: FastAPI) -> None:
    app.include_router(unguarded)
    assert missing_fresh_checks(app) == [
        "['POST'] /v1/workspaces/{ws}/api-keys",
        "['DELETE'] /v1/organisations/{org}/members/{member}",
    ]


def test_the_start_up_walk_refuses_an_app_with_such_a_route(app: FastAPI) -> None:
    refuse_missing_fresh_checks(app)
    app.include_router(unguarded)
    with pytest.raises(MissingFreshCheckError, match="api-keys"):
        refuse_missing_fresh_checks(app)


# Fails when a write route under a capability the registry marks for the fresh check is mounted without it.
