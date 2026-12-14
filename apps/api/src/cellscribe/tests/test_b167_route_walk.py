from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute

from cellscribe.core.access.declared import RouteCheck
from cellscribe.core.access.route_walk import api_routes, missing_fresh_checks, route_checks
from cellscribe.core.access.workspace import WorkspaceCheck, support_aware_context, workspace_context
from cellscribe.main import ROUTERS

USERS_WRITES = {
    "sendInvitations",
    "resendInvitation",
    "withdrawInvitation",
    "deactivateUser",
    "reactivateUser",
}
OWN_SUPPORT_CHECK = {"listBands", "listCauses"}


@pytest.fixture(scope="module")
def app() -> FastAPI:
    built = FastAPI()
    for router in ROUTERS:
        built.include_router(router)
    return built


def direct_calls(dependant: Dependant) -> Iterator[object]:
    yield dependant.call
    if dependant.call is workspace_context or isinstance(dependant.call, WorkspaceCheck):
        return
    for inner in dependant.dependencies:
        yield from direct_calls(inner)


def declared_checks(route: APIRoute) -> list[RouteCheck]:
    return list(route_checks(route.dependant))


def test_no_write_route_is_missing_its_fresh_check(app: FastAPI) -> None:
    assert missing_fresh_checks(app) == []


def test_every_users_manage_write_declares_the_ten_minute_check(app: FastAPI) -> None:
    found = {
        route.operation_id: [check.declared.fresh_minutes for check in declared_checks(route)]
        for route in api_routes(app.routes)
        if route.operation_id in USERS_WRITES
    }
    assert found == {name: [10] for name in USERS_WRITES}


def test_only_a_route_declaring_a_capability_or_checking_support_itself_reaches_support(app: FastAPI) -> None:
    reaching = {
        str(route.operation_id)
        for route in api_routes(app.routes)
        if support_aware_context in list(direct_calls(route.dependant))
    }
    assert reaching == OWN_SUPPORT_CHECK


def test_a_route_on_the_bare_context_is_refused_for_support(app: FastAPI) -> None:
    bare = {
        str(route.operation_id)
        for route in api_routes(app.routes)
        if workspace_context in list(direct_calls(route.dependant))
    }
    assert {"streamEvents", "getBrandingLogo"} <= bare


# B167 AD-1, AD-3, AD-5: the fresh-check walk is clean and support reaches only routes that name a capability.
