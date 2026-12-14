from fastapi import FastAPI

from cellscribe.core.access.route_walk import api_routes
from cellscribe.tests.contract_text import OPENAPI

PATH = (OPENAPI / "paths" / "mail-routing-hook.yaml").read_text(encoding="utf-8")
ROOT = (OPENAPI / "cellscribe.yaml").read_text(encoding="utf-8")


def test_the_contract_names_the_operation_and_its_scheme() -> None:
    assert "operationId: receiveRoutedMail" in PATH
    assert "security: [{ mailRouting: [] }]" in PATH
    assert "mailRouting:" in ROOT


def test_the_hook_is_mounted_as_the_contract_names_it(app: FastAPI) -> None:
    routes = [route for route in api_routes(app.routes) if route.operation_id == "receiveRoutedMail"]
    assert [(route.path, route.methods, route.status_code) for route in routes] == [
        ("/v1/hooks/mail-routing", {"POST"}, 202)
    ]


def test_the_answers_are_the_contract_statuses_only() -> None:
    codes = {line.strip().split(":")[0].strip('"') for line in PATH.splitlines() if line.startswith('    "')}
    assert codes == {"202", "401", "413", "429", "503"}


# receiveRoutedMail against the contract: its path, method, security scheme and statuses.
