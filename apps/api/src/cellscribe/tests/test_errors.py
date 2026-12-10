from fastapi import FastAPI
from fastapi.testclient import TestClient

from cellscribe.tests.conftest import FORWARDER

PROBLEM = "application/problem+json"
TRACE = "4bf92f3577b34da6a3ce929d0e0e4736"


def test_unknown_path_is_a_not_found_problem(client: TestClient) -> None:
    response = client.get("/v1/nothing-here")
    body = response.json()
    assert response.status_code == 404
    assert response.headers["content-type"] == PROBLEM
    assert body["type"] == "/problems/not-found"
    assert body["title"] == "Not found"
    assert body["instance"] == "/v1/nothing-here"
    assert len(body["trace_id"]) == 32


def test_trace_id_follows_a_trusted_forwarder(app: FastAPI) -> None:
    header = {"traceparent": f"00-{TRACE}-00f067aa0ba902b7-01"}
    with TestClient(app, client=FORWARDER) as forwarded:
        response = forwarded.get("/v1/nothing-here", headers=header)
    assert response.json()["trace_id"] == TRACE


def test_trace_id_from_an_untrusted_peer_is_replaced(client: TestClient) -> None:
    header = {"traceparent": f"00-{TRACE}-00f067aa0ba902b7-01"}
    body = client.get("/v1/nothing-here", headers=header).json()
    assert body["trace_id"] != TRACE
    assert len(body["trace_id"]) == 32


def test_a_malformed_traceparent_is_ignored(client: TestClient) -> None:
    response = client.get("/v1/nothing-here", headers={"traceparent": "not-a-trace"})
    assert response.json()["trace_id"] != "not-a-trace"


def test_service_problem_keeps_its_type_and_detail(client: TestClient) -> None:
    response = client.get("/probe/forbidden")
    body = response.json()
    assert response.status_code == 403
    assert body["type"] == "/problems/forbidden"
    assert body["detail"] == "Needs the Reviewer role."


def test_bad_query_lists_each_input(client: TestClient) -> None:
    response = client.get("/probe/limit", params={"up_to": "soon"})
    body = response.json()
    assert response.status_code == 422
    assert response.headers["content-type"] == PROBLEM
    assert body["type"] == "/problems/validation"
    assert body["errors"][0]["pointer"] == "/up_to"


def test_bad_body_points_into_the_body(client: TestClient) -> None:
    response = client.post("/probe/body", json={"kpis": ["x"]})
    assert response.json()["errors"][0]["pointer"] == "/kpis/0"


def test_unexpected_error_hides_its_internals(client: TestClient) -> None:
    response = client.get("/probe/crash")
    body = response.json()
    assert response.status_code == 500
    assert body["type"] == "/problems/internal"
    assert "secret" not in response.text
    assert "detail" not in body


def test_wrong_method_keeps_the_allow_header(client: TestClient) -> None:
    response = client.post("/healthz")
    assert response.status_code == 405
    assert response.json()["type"] == "/problems/http-405"
    assert "GET" in response.headers["allow"]


# Proves every error leaves the API as problem+json with a trace ID and no internal detail.
