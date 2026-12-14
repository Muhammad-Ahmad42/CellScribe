from typing import Any
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import ProblemError
from cellscribe.modules.field.web.cells import service
from cellscribe.modules.field.web.cells.schemas import CellCorrection


def context(role: Role, *held: Capability) -> Any:
    found = MagicMock()
    found.role = role
    found.capabilities = frozenset(held)
    return found


def test_a_cursor_round_trips_and_a_bad_one_is_refused() -> None:
    assert service.decode_cursor(service.encode_cursor("NR_0415_1")) == "NR_0415_1"
    assert service.encode_cursor("NR_0415_1") == "eyJuYW1lIjoiTlJfMDQxNV8xIn0"
    assert service.decode_cursor(None) is None
    for bad in ("not-a-cursor", "e30", "eyJuYW1lIjoxfQ"):
        with pytest.raises(ProblemError) as caught:
            service.decode_cursor(bad)
        assert caught.value.kind.status == 422


def test_a_field_engineer_gets_403_on_the_list() -> None:
    with pytest.raises(ProblemError) as caught:
        service.refuse_field_engineer(context(Role.FIELD_ENGINEER, Capability.CELLS_READ))
    assert caught.value.kind.status == 403
    service.refuse_field_engineer(context(Role.WORKSPACE_ADMIN, Capability.CELLS_READ))


def test_import_and_correct_are_withheld_without_cells_manage() -> None:
    allowed, withheld = service.page_actions(context(Role.ENGINEER, Capability.CELLS_READ))
    assert (allowed, [w.action for w in withheld]) == ([], ["import", "correct"])
    assert {w.code for w in withheld} == {"missing_capability"}
    allowed, withheld = service.page_actions(context(Role.WORKSPACE_ADMIN, Capability.CELLS_MANAGE))
    assert (allowed, withheld) == (["import", "correct"], [])


def test_a_correction_needs_at_least_one_known_field_in_range() -> None:
    assert CellCorrection.model_validate({"azimuth_deg": 125}).model_dump(exclude_unset=True) == {
        "azimuth_deg": 125
    }
    nulled = CellCorrection.model_validate({"band": None, "region_id": None})
    assert nulled.model_dump(exclude_unset=True) == {"band": None, "region_id": None}
    for bad in (
        {},
        {"azimuth_deg": 360},
        {"pci": 1008},
        {"name": "x"},
        {"site_code": None},
        {"latitude": 91},
    ):
        with pytest.raises(ValidationError):
            CellCorrection.model_validate(bad)
    CellCorrection.model_validate({"region_id": str(uuid4())})


# Unit tests for J9's cursor, withheld actions, field-engineer refusal and the correction's validation.
