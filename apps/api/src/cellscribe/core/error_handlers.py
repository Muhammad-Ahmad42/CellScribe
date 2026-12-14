import logging

import psycopg
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DBAPIError
from starlette.exceptions import HTTPException as StarletteHTTPException

from cellscribe.core.database_errors import problem_for_database_error
from cellscribe.core.field_errors import field_errors, names_a_path_part
from cellscribe.core.http_hardening import HARDENING_HEADERS, trace_id_for
from cellscribe.core.problems import (
    INTERNAL,
    NOT_FOUND,
    PROBLEM_MEDIA_TYPE,
    VALIDATION,
    Problem,
    ProblemError,
    problem_type_for_status,
)

PASSED_HEADERS = {"allow", "retry-after", "www-authenticate"}
logger = logging.getLogger("cellscribe.errors")


def problem_response(request: Request, error: ProblemError) -> JSONResponse:
    kind, detail, errors, found = error.kind, error.detail, error.errors, error.extras
    server_side = kind.status >= 500
    problem = Problem(
        type=kind.uri,
        title=kind.title,
        status=kind.status,
        detail=None if server_side else detail,
        instance=request.url.path,
        trace_id=trace_id_for(request),
        errors=None if server_side else errors,
        required_roles=list(found.required_roles) if found.required_roles else None,
        max_age_minutes=found.max_age_minutes,
        min_app_version=found.min_app_version,
    )
    body = problem.model_dump(mode="json", exclude_none=True)
    answer_headers = {**HARDENING_HEADERS, **error.headers}
    return JSONResponse(body, status_code=kind.status, headers=answer_headers, media_type=PROBLEM_MEDIA_TYPE)


async def handle_problem(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, ProblemError):
        return await handle_unexpected(request, exc)
    return problem_response(request, exc)


async def handle_http(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, StarletteHTTPException):
        return await handle_unexpected(request, exc)
    kind = problem_type_for_status(exc.status_code)
    passed = {name: value for name, value in (exc.headers or {}).items() if name.lower() in PASSED_HEADERS}
    return problem_response(request, ProblemError(kind, headers=passed))


async def handle_validation(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, RequestValidationError):
        return await handle_unexpected(request, exc)
    raw = exc.errors()
    if names_a_path_part(raw):
        return problem_response(request, ProblemError(NOT_FOUND))
    return problem_response(request, ProblemError(VALIDATION, errors=field_errors(raw)))


def log_unexpected(request: Request, exc: BaseException) -> None:
    route = getattr(request.scope.get("route"), "path", "unmatched")
    context = {
        "trace_id": trace_id_for(request),
        "error_class": type(exc).__name__,
        "method": request.method,
        "route": str(route),
    }
    logger.error("unexpected error", extra=context)


async def handle_database(request: Request, exc: Exception) -> JSONResponse:
    found = problem_for_database_error(exc)
    if found.kind is INTERNAL:
        log_unexpected(request, exc)
    return await handle_problem(request, found)


async def handle_unexpected(request: Request, exc: Exception) -> JSONResponse:
    log_unexpected(request, exc)
    return problem_response(request, ProblemError(INTERNAL))


def install_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ProblemError, handle_problem)
    app.add_exception_handler(StarletteHTTPException, handle_http)
    app.add_exception_handler(RequestValidationError, handle_validation)
    app.add_exception_handler(DBAPIError, handle_database)
    app.add_exception_handler(psycopg.Error, handle_database)
    app.add_exception_handler(Exception, handle_unexpected)


# Turns every error the API raises into an RFC 9457 problem+json answer with a trace ID and no framework text.
