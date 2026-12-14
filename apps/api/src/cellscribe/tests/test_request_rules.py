import io
import json
import logging
from typing import Annotated

import pytest
from fastapi import APIRouter, Depends, FastAPI
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
from pydantic import BaseModel

from cellscribe.core.etags import IfMatch, etag, if_match, parse_if_match, require_match, require_updated
from cellscribe.core.idempotency.body import MAX_BODY_BYTES
from cellscribe.core.idempotency.hashing import canonical_body, request_hash
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.logs import APP_LOGGER, JsonFormatter
from cellscribe.core.problems import ProblemError

STORE: dict[str, int] = {"version": 3}
tagged = APIRouter(prefix="/probe/tagged")


class Change(BaseModel):
    text: str


@tagged.get("")
async def read_item() -> JSONResponse:
    return JSONResponse(STORE, headers={"ETag": etag(STORE["version"])})


@tagged.patch("")
async def change_item(change: Change, expected: Annotated[IfMatch, Depends(if_match)]) -> JSONResponse:
    allowed = expected.allowed()
    updated = 1 if allowed is None or STORE["version"] in allowed else 0
    require_updated(updated)
    STORE["version"] += 1
    return JSONResponse(STORE, headers={"ETag": etag(STORE["version"])})


@tagged.post("/crash")
async def crash(change: Change) -> None:
    raise RuntimeError(f"tenant text {change.text}")


@tagged.post("/keyed")
async def keyed(asked: Annotated[RequestKey, Depends(request_key)]) -> str:
    return asked.request_hash.hex()


@pytest.fixture
def tagged_client(app: FastAPI) -> TestClient:
    app.include_router(tagged)
    return TestClient(app, raise_server_exceptions=False)


def test_request_hash_covers_method_path_query_and_canonical_json() -> None:
    one = request_hash("post", "/v1/x", "", b'{"a": 1, "b": 2}', "application/json")
    assert one == request_hash("POST", "/v1/x", "", b'{"b":2,"a":1}', "application/json; charset=utf-8")
    assert one != request_hash("POST", "/v1/x", "", b'{"a": 1, "b": 3}', "application/json")
    assert one != request_hash("POST", "/v1/y", "", b'{"a": 1, "b": 2}', "application/json")
    assert one != request_hash("POST", "/v1/x", "q=1", b'{"a": 1, "b": 2}', "application/json")
    assert request_hash("POST", "/a", "b", b"", None) != request_hash("POST", "/ab", "", b"", None)
    assert canonical_body(b"not json", "application/json") == b"not json"
    assert canonical_body(b"raw", "text/plain") == b"raw"


@pytest.mark.parametrize(
    ("value", "versions", "any_version"),
    [
        ('"3"', {3}, False),
        ('"3", "4"', {3, 4}, False),
        ('W/"3"', set(), False),
        ('W/"3", "5"', {5}, False),
        ("3", set(), False),
        ('"a3"', set(), False),
        ("*", set(), True),
        ('"2147483647"', {2147483647}, False),
        ('"2147483648", "4"', {4}, False),
        ('"999999999999999999"', set(), False),
    ],
)
def test_if_match_reads_strong_tags_lists_and_star(value: str, versions: set[int], any_version: bool) -> None:
    found = parse_if_match(value)
    assert (set(found.versions), found.any_version) == (versions, any_version)


def test_if_match_is_required_and_a_stale_or_weak_tag_never_matches() -> None:
    for missing in (None, "", "  "):
        with pytest.raises(ProblemError) as raised:
            parse_if_match(missing)
        assert raised.value.kind.status == 428
    with pytest.raises(ProblemError) as stale:
        require_match(parse_if_match('W/"3"'), 3)
    assert stale.value.kind.status == 412
    require_match(parse_if_match("*"), 9)
    assert etag(3) == '"3"'
    with pytest.raises(ValueError, match="negative"):
        etag(-1)


def test_the_etag_route_answers_428_412_then_succeeds(tagged_client: TestClient) -> None:
    read = tagged_client.get("/probe/tagged")
    tag = read.headers["etag"]
    body = {"text": "new"}
    missing = tagged_client.patch("/probe/tagged", json=body)
    assert (missing.status_code, missing.json()["type"]) == (428, "/problems/if-match-required")
    stale = tagged_client.patch("/probe/tagged", json=body, headers={"If-Match": '"1"'})
    assert (stale.status_code, stale.json()["type"]) == (412, "/problems/content-changed")
    done = tagged_client.patch("/probe/tagged", json=body, headers={"If-Match": tag})
    assert done.status_code == 200
    assert done.headers["etag"] == f'"{int(tag.strip(chr(34))) + 1}"'
    again = tagged_client.patch("/probe/tagged", json=body, headers={"If-Match": tag})
    assert again.status_code == 412


def test_a_deeply_nested_body_is_hashed_as_raw_bytes(tagged_client: TestClient) -> None:
    deep = b"[" * 100_000 + b"]" * 100_000
    headers = {"Idempotency-Key": "k", "Content-Type": "application/json"}
    answer = tagged_client.post("/probe/tagged/keyed", content=deep, headers=headers)
    assert answer.status_code == 200
    assert answer.json() == request_hash("POST", "/probe/tagged/keyed", "", deep, None).hex()


def test_a_body_over_one_mebibyte_is_refused_with_a_pointer_at_the_root(tagged_client: TestClient) -> None:
    headers = {"Idempotency-Key": "k", "Content-Type": "application/json"}
    for body in (b" " * (MAX_BODY_BYTES + 1), iter([b" " * MAX_BODY_BYTES, b" "])):
        answer = tagged_client.post("/probe/tagged/keyed", content=body, headers=headers)
        assert (answer.status_code, answer.json()["type"]) == (422, "/problems/validation")
        assert answer.json()["errors"][0]["pointer"] == "/"
    fits = tagged_client.post("/probe/tagged/keyed", content=b" " * MAX_BODY_BYTES, headers=headers)
    assert fits.status_code == 200


def test_an_unexpected_error_is_logged_with_its_trace_and_no_body(tagged_client: TestClient) -> None:
    stream = io.StringIO()
    handler = logging.StreamHandler(stream)
    handler.setFormatter(JsonFormatter())
    logging.getLogger(APP_LOGGER).addHandler(handler)
    try:
        answer = tagged_client.post("/probe/tagged/crash", json={"text": "secret-cell-NR_0412"})
    finally:
        logging.getLogger(APP_LOGGER).removeHandler(handler)
    assert answer.status_code == 500
    lines = [json.loads(line) for line in stream.getvalue().splitlines()]
    logged = next(line for line in lines if line["message"] == "unexpected error")
    assert logged["level"] == "ERROR"
    assert logged["trace_id"] == answer.json()["trace_id"]
    assert (logged["error_class"], logged["method"], logged["route"]) == (
        "RuntimeError",
        "POST",
        "/probe/tagged/crash",
    )
    assert "secret-cell" not in stream.getvalue()
    assert "tenant text" not in stream.getvalue()


# Unit tests of the request rules: the idempotency hash, If-Match and ETags on a probe route, B94's log.
