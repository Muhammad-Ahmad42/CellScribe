from fastapi import FastAPI

from cellscribe.core.access.route_walk import api_routes
from cellscribe.modules.intake.mailboxes.schemas import Mailbox, MailboxPage
from cellscribe.tests.contract_text import OPENAPI, block, keys_at


def properties(name: str) -> set[str]:
    text = (OPENAPI / "schemas" / name).read_text(encoding="utf-8")
    return keys_at(block(text, "properties:", 2), 4)


def test_the_models_have_exactly_the_contract_properties() -> None:
    assert set(Mailbox.model_fields) == properties("mailbox.yaml")
    assert set(MailboxPage.model_fields) == properties("mailbox-page.yaml")


def test_list_mailboxes_is_mounted_as_the_contract_names_it(app: FastAPI) -> None:
    routes = [route for route in api_routes(app.routes) if route.operation_id == "listMailboxes"]
    assert [(route.path, route.methods) for route in routes] == [("/v1/workspaces/{ws}/mailboxes", {"GET"})]
    assert "operationId: listMailboxes" in (OPENAPI / "paths" / "mailboxes.yaml").read_text(encoding="utf-8")


# listMailboxes against the contract: the operation ID, path, method and the model properties.
