from uuid import UUID

import psycopg
import pytest
from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from psycopg.pq import DiagnosticField
from pydantic import BaseModel
from sqlalchemy.exc import DBAPIError, OperationalError

from cellscribe.core.database_errors import problem_for_database_error
from cellscribe.core.field_errors import MAX_FIELD_ERRORS
from cellscribe.core.problems import RATE_LIMITED, UNAVAILABLE, ProblemError

routes = APIRouter(prefix="/mapping")


class Many(BaseModel):
    values: list[int]


def database_error(state: str, message: str) -> psycopg.Error:
    info: dict[int, bytes | None] = {
        DiagnosticField.SQLSTATE: state.encode(),
        DiagnosticField.MESSAGE_PRIMARY: message.encode(),
    }
    return psycopg.Error(message, info=info)


@routes.get("/items/{item}")
async def item(item: UUID) -> str:
    return str(item)


@routes.post("/many")
async def many(payload: Many) -> int:
    return len(payload.values)


@routes.get("/limited")
async def limited() -> None:
    raise ProblemError(RATE_LIMITED, "Try again in 30 seconds.", headers={"Retry-After": "30"})


@routes.get("/down")
async def down() -> None:
    raise ProblemError(UNAVAILABLE, "secret host db-7 is down")


@routes.get("/database/{state}/{message}")
async def database(state: str, message: str) -> None:
    raise DBAPIError("SELECT 1", {}, database_error(state, message))


@pytest.fixture
def mapped(app: FastAPI) -> TestClient:
    app.include_router(routes)
    return TestClient(app, raise_server_exceptions=False)


@pytest.mark.parametrize(
    ("state", "message", "status", "kind"),
    [
        ("CS400", "subject-incomplete", 400, "/problems/validation"),
        ("CS403", "not-organisation-admin", 403, "/problems/forbidden"),
        ("CS404", "person-not-found", 404, "/problems/not-found"),
        ("CS404", "invitation-invalid", 404, "/problems/invitation-invalid"),
        ("CS409", "account-conflict", 409, "/problems/http-409"),
        ("CS409", "last-workspace-admin", 409, "/problems/last-workspace-admin"),
        ("CS409", "invitation-used", 409, "/problems/invitation-used"),
        ("CS410", "invitation-expired", 410, "/problems/invitation-expired"),
        ("42501", "audit-append-only", 403, "/problems/forbidden"),
        ("55P03", "lock", 503, "/problems/unavailable"),
        ("40001", "serialise", 503, "/problems/unavailable"),
        ("23505", "duplicate key", 500, "/problems/internal"),
    ],
)
def test_sqlstates_map_to_problem_types(state: str, message: str, status: int, kind: str) -> None:
    found = problem_for_database_error(DBAPIError("SELECT 1", {}, database_error(state, message)))
    assert (found.kind.status, found.kind.uri) == (status, kind)


@pytest.mark.parametrize("state", ["25P03", "25P04", "57014", "40P01"])
def test_timeouts_and_cancels_are_retryable(state: str) -> None:
    found = problem_for_database_error(DBAPIError("SELECT 1", {}, database_error(state, "timeout")))
    assert (found.kind.status, found.headers) == (503, {"Retry-After": "1"})


@pytest.mark.parametrize(
    "cause",
    [
        psycopg.OperationalError("the connection is closed"),
        psycopg.errors.AdminShutdown("terminating connection"),
        psycopg.errors.ConnectionFailure("server closed the connection"),
    ],
)
def test_a_lost_connection_is_retryable(cause: psycopg.Error) -> None:
    found = problem_for_database_error(OperationalError("SELECT 1", {}, cause))
    assert (found.kind.uri, found.headers) == ("/problems/unavailable", {"Retry-After": "1"})


def test_a_serialisation_failure_keeps_its_own_state() -> None:
    cause = psycopg.errors.SerializationFailure("could not serialize")
    assert problem_for_database_error(cause).kind.status == 503


def test_the_last_admin_problem_says_what_to_do(mapped: TestClient) -> None:
    body = mapped.get("/mapping/database/CS409/last-workspace-admin").json()
    assert body["detail"] == "Every workspace keeps a workspace admin. Make someone else its admin first."


def test_a_retryable_refusal_has_retry_after_and_no_detail(mapped: TestClient) -> None:
    response = mapped.get("/mapping/database/40001/serialise")
    assert response.headers["retry-after"] == "1"
    assert "detail" not in response.json()


def test_unknown_database_errors_are_500_without_text(mapped: TestClient) -> None:
    response = mapped.get("/mapping/database/23505/duplicate")
    assert response.status_code == 500
    assert set(response.json()) == {"type", "title", "status", "instance", "trace_id"}


def test_a_5xx_problem_never_carries_detail(mapped: TestClient) -> None:
    response = mapped.get("/mapping/down")
    assert response.status_code == 503
    assert "secret" not in response.text


def test_a_rate_limited_answer_has_retry_after(mapped: TestClient) -> None:
    response = mapped.get("/mapping/limited")
    assert (response.status_code, response.headers["retry-after"]) == (429, "30")
    assert response.json()["detail"] == "Try again in 30 seconds."


def test_a_malformed_path_id_is_not_found(mapped: TestClient) -> None:
    response = mapped.get("/mapping/items/not-a-uuid")
    assert response.status_code == 404
    assert response.json()["type"] == "/problems/not-found"


def test_validation_errors_are_capped_and_use_fixed_text(mapped: TestClient) -> None:
    response = mapped.post("/mapping/many", json={"values": ["x"] * 50})
    errors = response.json()["errors"]
    assert response.status_code == 422
    assert len(errors) == MAX_FIELD_ERRORS
    assert {error["detail"] for error in errors} == {"has the wrong type"}


def test_framework_text_is_never_sent(mapped: TestClient) -> None:
    response = mapped.get("/mapping/nowhere")
    assert "detail" not in response.json()
    assert "Not Found" not in response.text


def test_answers_carry_the_hardening_headers(mapped: TestClient) -> None:
    for path in ("/healthz", "/mapping/nowhere", "/mapping/limited"):
        response = mapped.get(path)
        assert response.headers["x-content-type-options"] == "nosniff"
        assert response.headers["cache-control"] == "no-store"
        assert "server" not in response.headers


# The error table: SQLSTATEs, 5xx without detail, Retry-After, malformed path IDs, capped validation, headers.
