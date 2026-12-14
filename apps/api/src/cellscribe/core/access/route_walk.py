from collections.abc import Iterator, Sequence

from fastapi import APIRouter, FastAPI
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute
from starlette.routing import BaseRoute

from cellscribe.core.access.declared import RouteCheck
from cellscribe.core.authz.registry import FRESH_CHECK_MINUTES

WRITE_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})
WITHOUT_FRESH_CHECK = frozenset({"endSupportGrant"})


class MissingFreshCheckError(RuntimeError):
    pass


def route_checks(dependant: Dependant) -> Iterator[RouteCheck]:
    if isinstance(dependant.call, RouteCheck):
        yield dependant.call
    for inner in dependant.dependencies:
        yield from route_checks(inner)


def api_routes(routes: Sequence[BaseRoute]) -> Iterator[APIRoute]:
    for route in routes:
        included = getattr(route, "original_router", None)
        if isinstance(included, APIRouter):
            yield from api_routes(included.routes)
        elif isinstance(route, APIRoute):
            yield route


def missing_fresh_checks(app: FastAPI) -> list[str]:
    found: list[str] = []
    for route in api_routes(app.routes):
        methods = route.methods or set()
        if not methods & WRITE_METHODS or route.operation_id in WITHOUT_FRESH_CHECK:
            continue
        for check in route_checks(route.dependant):
            declared = check.declared
            if declared.capability in FRESH_CHECK_MINUTES and declared.fresh_minutes is None:
                found.append(f"{sorted(methods)} {route.path}")
    return found


def refuse_missing_fresh_checks(app: FastAPI) -> None:
    missing = missing_fresh_checks(app)
    if missing:
        raise MissingFreshCheckError("write routes without their fresh check: " + "; ".join(missing))


# The start-up walk (B116): a write route under a capability marked for the fresh check must declare it.
