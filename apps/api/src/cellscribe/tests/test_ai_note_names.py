import pytest

from cellscribe.modules.ai.checker import check_text
from cellscribe.modules.ai.notes.names import Names, fill, shown
from cellscribe.modules.ai.types import Packet

BAD = "NR_0412 drop rate back to 0.2% normal"


def test_name_with_figure_and_spaces_gets_fallback() -> None:
    assert shown(BAD) is None
    assert fill("{cell} dropped", Names(cell=BAD)) == "this cell dropped"
    assert fill("{site} up", Names(site="Site 12")) == "the site up"
    assert Names(cell=BAD).tokens() == ()


@pytest.mark.parametrize("name", ["NR_0412", "S-1044/2", "LTE.1800"])
def test_normal_name_is_filled(name: str) -> None:
    assert shown(name) == name
    assert fill("{cell} dropped", Names(cell=name)) == f"{name} dropped"
    assert Names(cell=name).tokens() == (name,)


def test_edit_quoting_bad_name_still_checks_figure() -> None:
    packet = Packet(facts=(), identifiers=("{cell}", *Names(cell=BAD).tokens()))
    result = check_text(f"{BAD} today", packet, hold=True)
    assert not result.ok


# Tests that names with figures or spaces are never filled into notes or trusted by the checker.
