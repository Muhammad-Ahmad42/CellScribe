from pathlib import Path

import pytest

from cellscribe.tests.fake_clamd import built_test_virus
from cellscribe.tests.intake_files import MACRO_TYPES, workbook, zip_bytes
from cellscribe.tests.integration.gate_tools import (
    Case,
    Sent,
    attachments,
    deliver,
    holds,
    jobs_named,
    mail,
    new_case,
    outcome,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"
OLE2 = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\x00" * 64


@pytest.fixture
def case(database: Database, tmp_path: Path) -> Case:
    return new_case(database, tmp_path)


def with_file(data: bytes, name: str, subtype: str = "octet-stream") -> bytes:
    found = mail()
    found.add_attachment(data, maintype="application", subtype=subtype, filename=name)
    return found.as_bytes()


def held_for(case: Case, data: bytes, name: str) -> tuple[list[list[str]], list[tuple[object, ...]]]:
    stored = deliver(case, with_file(data, name))
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "quarantine"
        return holds(admin, stored.message_id), attachments(admin, stored.message_id)


def test_a_good_csv_passes_and_its_object_is_stored(case: Case) -> None:
    stored = deliver(case, with_file(CSV, "KPI_18Nov.csv", "csv"))
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "pass"
        found = attachments(admin, stored.message_id)
        assert found == [("KPI_18Nov.csv", "text/csv", len(CSV), "clean", "allowed", None, True)]
        assert jobs_named(admin, case.workspace, "agent") != []


def test_an_infected_attachment_is_held_and_its_object_deleted(case: Case) -> None:
    reasons, found = held_for(case, CSV + built_test_virus(), "KPI_18Nov.csv")
    assert reasons == [["infected"]]
    assert found[0][3:] == ("infected", "infected", "Eicar-Test-Signature", False)
    assert list(Path(case.root).rglob("attachment-*")) == []


def test_a_zip_bomb_and_a_path_traversal_are_held_as_archive_limits(case: Case) -> None:
    bomb = zip_bytes({"zeros.csv": b"0" * 20_000_000})
    assert held_for(case, bomb, "week46.zip")[0] == [["archive_limits"]]
    assert held_for(case, zip_bytes({"../../evil.csv": CSV}), "week46.zip")[0] == [["archive_limits"]]


def test_a_macro_workbook_ole2_and_a_wrong_type_behind_xlsx_are_held(case: Case) -> None:
    assert held_for(case, workbook(types=MACRO_TYPES), "KPI.xlsm")[0] == [["type_not_allowed"]]
    assert held_for(case, workbook({"xl/vbaProject.bin": b"x"}), "KPI.xlsx")[0] == [["type_not_allowed"]]
    assert held_for(case, OLE2, "KPI.xls")[0] == [["type_not_allowed"]]
    reasons, found = held_for(case, b"MZ" + b"\x00" * 200, "KPI.xlsx")
    assert reasons == [["type_not_allowed"]]
    assert found[0][4] == "type_not_allowed"


def test_an_oversize_attachment_is_held(case: Case) -> None:
    with case.database.admin() as admin:
        admin.execute(
            "INSERT INTO intake.file_rule (workspace_id, media_type, allowed, max_bytes) "
            "VALUES (%s, 'text/csv', true, 5000000)",
            (case.workspace,),
        )
    assert held_for(case, b"a,b\n" * 1_300_000, "big.csv")[0] == [["too_large"]]


def test_an_attachment_name_is_escaped_and_kept_short(case: Case) -> None:
    reasons, found = held_for(case, OLE2, "a" + chr(0x202E) + "gnp.xls")
    assert reasons == [["type_not_allowed"]]
    assert found[0][0] == "agnp.xls"


def test_every_reason_found_is_kept_on_the_one_hold(case: Case) -> None:
    raw = with_file(OLE2, "KPI.xls")
    stored = deliver(case, raw, Sent(auth=""))
    with case.database.admin() as admin:
        assert holds(admin, stored.message_id) == [["authentication_failed", "type_not_allowed"]]


# Gate tests for attachments: infected, bombs, traversal, refused types, sizes and kept reasons.
