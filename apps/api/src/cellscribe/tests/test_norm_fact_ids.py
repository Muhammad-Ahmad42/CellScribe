import re
from datetime import date

import pytest

from cellscribe.modules.normalisation.analysis_types import FactKey
from cellscribe.modules.normalisation.service import fact_id, read_fact_id

PATTERN = r"^[a-z_]+\.[A-Za-z0-9_-]+$"


@pytest.mark.parametrize("kind", ["kpi_value", "baseline"])
def test_norm_fact_id_reads_back_what_it_wrote(kind: str) -> None:
    key = FactKey("kpi_value" if kind == "kpi_value" else "baseline", 4182, 7, date(2026, 11, 17))
    text = fact_id(key)
    assert text.startswith(f"{kind}.")
    assert read_fact_id(text) == key


def test_norm_fact_id_matches_the_contract_pattern_and_length() -> None:
    text = fact_id(FactKey("kpi_value", 2_000_000_000, 65535, date(9999, 12, 31)))
    assert re.fullmatch(PATTERN, text)
    assert len(text) <= 64


def test_norm_fact_ids_differ_by_kind_cell_slot_and_day() -> None:
    day = date(2026, 11, 17)
    seen = {
        fact_id(FactKey("kpi_value", 1, 1, day)),
        fact_id(FactKey("kpi_value", 2, 1, day)),
        fact_id(FactKey("kpi_value", 1, 2, day)),
        fact_id(FactKey("kpi_value", 1, 1, date(2026, 11, 18))),
    }
    assert len(seen) == 4
    assert fact_id(FactKey("baseline", 1, 1, day)) != fact_id(FactKey("kpi_value", 1, 1, day))


@pytest.mark.parametrize(
    "text",
    [
        "",
        "kpi_value",
        "kpi_value.",
        ".abc",
        "aggregate.AAAAAAAAAAAA",
        "kpi_value.not base64!!",
        "kpi_value.AAAA",
        "kpi_value.AAAAAAAAAAAAAAAA",
        "kpi_value.AAAAAAAAAAAAAA",
        "kpi_value.é",
        "kpi_value.AAAAAAAAAAAA.extra",
        "KPI_VALUE.AAAAAAAAAAAAAA",
    ],
)
def test_norm_fact_id_refuses_anything_malformed(text: str) -> None:
    assert read_fact_id(text) is None


def test_norm_fact_id_refuses_a_non_canonical_form_of_a_real_id() -> None:
    good = fact_id(FactKey("kpi_value", 5, 3, date(2026, 1, 1)))
    assert read_fact_id(good + "=") is None
    assert read_fact_id(good[:-1] + ("B" if good[-1] != "B" else "C")) is None


def test_norm_fact_id_will_not_write_what_it_cannot_read() -> None:
    with pytest.raises(ValueError, match="no ID"):
        fact_id(FactKey("aggregate", 1, 1, date(2026, 1, 1)))  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="out of range"):
        fact_id(FactKey("kpi_value", 0, 1, date(2026, 1, 1)))


# Fact IDs both ways: kind prefix, opaque form, the contract's pattern, and refusal of anything malformed.
