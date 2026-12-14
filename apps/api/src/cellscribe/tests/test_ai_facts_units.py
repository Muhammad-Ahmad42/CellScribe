from datetime import date
from decimal import Decimal
from uuid import uuid4

from cellscribe.modules.ai.facts.canonical import packet_from_json, packet_hash
from cellscribe.modules.ai.facts.resolve import parse_scope
from cellscribe.modules.ai.facts.rows import decode, slice_page
from cellscribe.modules.ai.facts.store import new_fact_id
from cellscribe.modules.ai.types import Fact, Packet
from cellscribe.modules.normalisation.service import FactSource

DAY = date(2026, 11, 17)


def packet(order: bool = False) -> Packet:
    first = Fact(
        key="value", kind="kpi_value", value=Decimal("51.5"), unit="%", precision=1, scope="cells:1/slot:1"
    )
    second = Fact(key="normal", kind="baseline", value=Decimal("74.0"), unit="%", precision=1)
    return Packet(facts=(second, first) if order else (first, second), dates=(DAY.isoformat(),))


def test_the_packet_hash_is_stable_and_survives_a_round_trip() -> None:
    one = packet_hash(packet())
    assert one == packet_hash(packet())
    assert len(one) == 64
    body = packet().model_dump(mode="json", exclude={"hash"})
    assert packet_hash(packet_from_json(body, one)) == one
    assert packet_hash(packet(order=True)) != one


def test_a_changed_figure_changes_the_hash() -> None:
    other = packet().model_copy(
        update={"facts": (packet().facts[0].model_copy(update={"value": Decimal("51.6")}),)}
    )
    assert packet_hash(other) != packet_hash(packet())


def sources(count: int) -> list[FactSource]:
    return [FactSource(cell, 1, DAY, uuid4(), "f.csv", 100 + cell) for cell in range(1, count + 1)]


def test_rows_page_by_file_row_with_a_cursor() -> None:
    items = sources(60)
    first, cursor = slice_page(items, None, 25)
    assert [each.file_row for each in first] == list(range(101, 126))
    assert cursor is not None
    second, cursor = slice_page(items, decode(cursor), 25)
    assert second[0].file_row == 126
    assert cursor is not None
    last, cursor = slice_page(items, decode(cursor), 25)
    assert (len(last), cursor) == (10, None)


def test_fact_ids_follow_the_contract_pattern_and_scope_is_parsed() -> None:
    fact_id = new_fact_id("kpi_value")
    assert fact_id.startswith("kpi_value.")
    assert len(fact_id) <= 64
    assert parse_scope("cells:4,9/slot:2") == ((4, 9), 2)
    assert parse_scope("cell:4") is None


# Unit tests of the facts part: stable hash, row paging, fact ID shape and scope parsing.
