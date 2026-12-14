from collections.abc import Iterator
from datetime import date
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from psycopg.types.json import Jsonb

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
PRICE = {"amount": 0.5, "currency": "USD", "per": "cell_month"}


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from tools.client_for(database, patch)


def subscribe(database: Database, org: UUID) -> None:
    with database.admin() as conn:
        plans = {}
        for code, cells in (("cloud_monthly", 5000), ("cloud_annual", 8000)):
            found = uuid7()
            limits = Jsonb({"cells": cells, "workspaces": 10, "price": PRICE})
            conn.execute(
                "INSERT INTO commercial.plan (id, code, name, limits, features) VALUES (%s, %s, %s, %s, %s)",
                (found, f"{code}_{org.hex}", code.replace("_", " ").title(), limits, ["ask"]),
            )
            plans[code] = found
        conn.execute(
            "INSERT INTO commercial.subscription "
            "(id, organisation_id, plan_id, status, term_start, term_end) "
            "VALUES (%s, %s, %s, 'active', %s, %s)",
            (uuid7(), org, plans["cloud_monthly"], date(2026, 11, 1), date(2026, 12, 1)),
        )


def count(database: Database, space: UUID, day: date, figures: tuple[int, int, int]) -> None:
    with database.admin() as conn:
        conn.execute(
            "INSERT INTO commercial.usage_day (workspace_id, day, active_cells, reports, model_tokens) "
            "VALUES (%s, %s, %s, %s, %s)",
            (space, day, *figures),
        )


def test_the_plan_card_reads_the_commercial_tables_and_offers_other_plans(
    client: TestClient, database: Database
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("plans_and_licence",))
    url = f"/v1/organisations/{org}/subscription"
    assert client.get(url, headers=boss.headers()).json()["subscription"] is None
    subscribe(database, org)
    count(database, spaces[0], date(2026, 11, 30), (956, 31, 184200))
    found = client.get(url, headers=boss.headers()).json()
    plan = found["subscription"]
    assert (plan["plan"]["name"], plan["status"], plan["renews_at"]) == (
        "Cloud Monthly",
        "active",
        "2026-12-01T00:00:00Z",
    )
    used = {each["id"]: (each["used"], each["limit"]) for each in plan["limits"]}
    assert (used["cells"], used["workspaces"]) == ((956, 5000), (2, 10))
    assert [each["name"] for each in plan["available_plans"]] == ["Cloud Annual"]
    assert plan["payment_method"] is None
    assert found["allowed_actions"] == ["download_invoices"]


def test_usage_counts_each_workspace_and_never_shows_a_missing_figure_as_zero(
    client: TestClient, database: Database
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("plans_and_licence",))
    count(database, spaces[0], date(2026, 11, 29), (900, 10, 1000))
    count(database, spaces[0], date(2026, 11, 30), (956, 21, 2000))
    url = f"/v1/organisations/{org}/usage?period=2026-11"
    report = client.get(url, headers=boss.headers()).json()
    rows = {each["workspace_id"]: each for each in report["data"]}
    assert rows[str(spaces[0])]["reports"] == 31
    assert (rows[str(spaces[1])]["active_cells"], rows[str(spaces[1])]["missing_reason"]["code"]) == (
        None,
        "not_counted",
    )
    assert report["totals"] == {"active_cells": 956, "reports": 31, "model_tokens": 3000}
    assert (report["complete"], report["counted_to"]) == (False, "2026-11-30")
    count(database, spaces[1], date(2026, 11, 30), (640, 21, 500))
    assert client.get(url, headers=boss.headers()).json()["complete"] is True
    assert (
        client.get(f"/v1/organisations/{org}/usage?period=2026-13", headers=boss.headers()).status_code == 422
    )


def test_plan_changes_cards_and_invoices_say_billing_is_not_set_up(
    client: TestClient, database: Database
) -> None:
    org, _, boss = tools.organisation_with(database, ("plans_and_licence",))
    base = f"/v1/organisations/{org}"
    change = client.post(
        f"{base}/subscription/change", headers=tools.keyed(boss.headers()), json={"plan_id": "cloud_annual"}
    )
    assert (change.status_code, change.json()["type"]) == (503, "/problems/billing-not-configured")
    assert "payment provider" in change.json()["title"]
    card = client.post(f"{base}/payment-method/session", headers=tools.keyed(boss.headers()))
    assert card.status_code == 503
    assert client.get(f"{base}/invoices", headers=boss.headers()).json() == {"data": [], "next_cursor": None}
    assert client.get(f"{base}/invoices/{uuid7()}/download", headers=boss.headers()).status_code == 404


def test_one_organisation_never_reads_another_organisations_plan_or_usage(
    client: TestClient, database: Database
) -> None:
    org, spaces, _ = tools.organisation_with(database, ("plans_and_licence",))
    other, other_spaces, other_boss = tools.organisation_with(database, ("plans_and_licence",))
    subscribe(database, org)
    count(database, spaces[0], date(2026, 11, 30), (956, 31, 5))
    assert client.get(f"/v1/organisations/{org}/usage", headers=other_boss.headers()).status_code == 404
    mine = client.get(f"/v1/organisations/{other}/usage?period=2026-11", headers=other_boss.headers()).json()
    assert mine["totals"]["active_cells"] == 0
    assert {each["workspace_id"] for each in mine["data"]} == {str(each) for each in other_spaces}
    assert (
        client.get(f"/v1/organisations/{other}/subscription", headers=other_boss.headers()).json()[
            "subscription"
        ]
        is None
    )
    off = tools.organisation_with(database, (), off=("plans_and_licence",))
    assert client.get(f"/v1/organisations/{off[0]}/usage", headers=off[2].headers()).status_code == 404


# J18 end to end: the plan card and usage from the commercial tables, billing writes held until a provider.
