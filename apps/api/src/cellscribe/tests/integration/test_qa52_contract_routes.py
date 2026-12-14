import re
from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.contract_text import OPENAPI
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.settings_tools import base, park_jobs, settings_app
from cellscribe.tests.integration.sources_tools import Space, new_space

pytestmark = pytest.mark.integration
ROUTE = re.compile(r"^  (/v1/workspaces/\{ws\}\S*): \{ \$ref: \./paths/(\S+)\.yaml \}", re.MULTILINE)
CODE = re.compile(r'^    "?(\d{3}|5XX)"?:', re.MULTILINE)
GOOD = {"200", "202"}
COLUMNS = {"columns": [{"header": "Date", "target": {"kind": "date", "slot": None}}]}
OPERATIONS: dict[str, tuple[str, str]] = {
    "listLoads": ("GET", "/loads"),
    "getLoad": ("GET", "/loads/{id}"),
    "listLoadCells": ("GET", "/loads/{id}/cells"),
    "listLoadRejects": ("GET", "/loads/{id}/rejects"),
    "listLoadDays": ("GET", "/load-days"),
    "listKpis": ("GET", "/kpis"),
    "listKpiSettings": ("GET", "/kpis/settings"),
    "updateKpiSetting": ("PATCH", "/kpis/{id}"),
    "listGroups": ("GET", "/groups"),
    "getColumnMap": ("GET", "/sources/{id}/column-map"),
    "saveColumnMap": ("PATCH", "/sources/{id}/column-map"),
    "testSource": ("POST", "/sources/{id}/test"),
    "getSourceTest": ("GET", "/sources/{src}/tests/{id}"),
    "listSourceTestRejects": ("GET", "/sources/{src}/tests/{id}/rejects"),
    "listTopologyImports": ("GET", "/topology-imports"),
    "importTopology": ("POST", "/topology-imports"),
    "listTopologyImportRejects": ("GET", "/topology-imports/{id}/rejects"),
    "loadFileAgain": ("POST", "/files/{id}/loads"),
}
LISTS = [
    "listLoads",
    "listLoadCells",
    "listLoadRejects",
    "listLoadDays",
    "listKpis",
    "listKpiSettings",
    "listGroups",
    "listSourceTestRejects",
    "listTopologyImports",
    "listTopologyImportRejects",
]


def contract() -> dict[str, tuple[str, str, set[str]]]:
    found: dict[str, tuple[str, str, set[str]]] = {}
    index = (OPENAPI / "cellscribe.yaml").read_text(encoding="utf-8")
    for path, name in ROUTE.findall(index):
        text = (OPENAPI / "paths" / f"{name}.yaml").read_text(encoding="utf-8")
        for match in re.finditer(r"^(get|post|patch|put|delete):\n(.*?)(?=^\w|\Z)", text, re.M | re.S):
            op = re.search(r"operationId: (\w+)", match.group(2))
            if op:
                found[op.group(1)] = (match.group(1).upper(), path, set(CODE.findall(match.group(2))))
    return found


CONTRACT = contract()


@pytest.fixture(scope="module")
def client(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[TestClient]:
    root: Path = tmp_path_factory.mktemp("qa52c")
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


def call(
    client: TestClient, space: Space, name: str, ids: str, who: dict[str, str] | None
) -> httpx2.Response:
    method, template = OPERATIONS[name]
    path = template.replace("{src}", str(uuid4())).replace("{id}", ids)
    headers = dict(who or {})
    if method != "GET":
        headers["Idempotency-Key"] = str(uuid4())
    if name in ("updateKpiSetting", "saveColumnMap"):
        headers["If-Match"] = '"1"'
    body = {"agg": "mean"} if name == "updateKpiSetting" else COLUMNS if name == "saveColumnMap" else None
    files = {"file": ("s.csv", b"Site,Cell\n", "text/csv")} if name == "importTopology" else None
    return client.request(method, f"{base(space)}{path}", headers=headers, json=body, files=files)


def check(answer: httpx2.Response, name: str) -> None:
    allowed = CONTRACT[name][2] | GOOD
    assert str(answer.status_code) in allowed, (name, answer.status_code, answer.text[:200])
    if answer.status_code >= 400:
        assert answer.headers["content-type"].startswith("application/problem+json"), name
        assert answer.json()["status"] == answer.status_code


def test_qa52_e4_every_operation_is_mounted_where_the_contract_puts_it() -> None:
    for name, (method, template) in OPERATIONS.items():
        found = CONTRACT[name]
        assert found[0] == method, name
        shape = re.sub(r"\{(src|id)\}", "{x}", template)
        assert re.sub(r"\{\w+\}", "{x}", found[1].removeprefix("/v1/workspaces/{ws}")) == shape, name


@pytest.mark.parametrize("name", list(OPERATIONS))
def test_qa52_e4_a_missing_token_and_unknown_or_malformed_ids_answer_a_declared_problem(
    client: TestClient, database: Database, name: str
) -> None:
    space = new_space(database)
    refused = call(client, space, name, str(uuid4()), None)
    check(refused, name)
    assert refused.status_code == 401
    assert refused.json()["type"] == "/problems/unauthenticated"
    for ids in (str(uuid4()), "not-a-uuid", "0"):
        check(call(client, space, name, ids, space.admin), name)


@pytest.mark.parametrize("name", LISTS)
def test_qa52_e4_a_bad_limit_or_cursor_answers_a_declared_problem(
    client: TestClient, database: Database, name: str
) -> None:
    space = new_space(database)
    for query in ("limit=0", "limit=100000", "limit=abc", "cursor=junk", "limit=1&cursor="):
        template = OPERATIONS[name][1]
        path = template.replace("{src}", str(uuid4())).replace("{id}", str(uuid4()))
        answer = client.get(f"{base(space)}{path}?{query}", headers=space.admin)
        check(answer, name)


# QA for review point 8: 5.2's routes sit where the contract puts them and answer only problems it declares.
