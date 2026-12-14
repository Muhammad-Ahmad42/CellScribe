from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.normalisation.file_columns import Columns
from cellscribe.modules.normalisation.maps_schemas import (
    ColumnState,
    ColumnTarget,
    MapAction,
    MappedColumn,
)
from cellscribe.modules.normalisation.packs import header_key
from cellscribe.modules.normalisation.settings_schemas import WithheldAction, withheld
from cellscribe.modules.normalisation.staging import ColumnAssignment, ColumnMap

NOT_ALLOWED = "Your role can't change the mapping."
NOTHING_YET = "Upload a file first."


def _target(each: ColumnAssignment | None) -> ColumnTarget | None:
    return None if each is None or each.kind is None else ColumnTarget(kind=each.kind, slot=each.slot)


def _state(each: ColumnAssignment | None) -> ColumnState:
    if each is None or each.kind is None:
        return "not_mapped"
    return "ignored" if each.kind == "ignored" else "mapped"


def mapped_columns(saved: ColumnMap, file_columns: Columns | None) -> list[MappedColumn]:
    if file_columns is None:
        return [
            MappedColumn(
                header=each.header,
                example=None,
                target=_target(each),
                state=_state(each),
                mapped_in_version=None,
            )
            for each in saved.columns
        ]
    by_key = {header_key(each.header): each for each in saved.columns}
    seen: set[str] = set()
    found: list[MappedColumn] = []
    for header, example in file_columns:
        seen.add(header_key(header))
        each = by_key.get(header_key(header))
        found.append(
            MappedColumn(
                header=header,
                example=example,
                target=_target(each),
                state=_state(each),
                mapped_in_version=None,
            )
        )
    found += [
        MappedColumn(
            header=each.header,
            example=None,
            target=_target(each),
            state="not_in_file",
            mapped_in_version=saved.version,
        )
        for each in saved.columns
        if each.kind is not None and header_key(each.header) not in seen
    ]
    return found


def actions(can_manage: bool, has_file: bool, failed: bool) -> tuple[list[MapAction], list[WithheldAction]]:
    wanted: list[MapAction] = ["save", "test", "load_again"] if failed else ["save", "test"]
    if not can_manage:
        return [], [withheld(name, Capability.SOURCES_MANAGE, NOT_ALLOWED) for name in wanted]
    if has_file:
        return wanted, []
    held = WithheldAction(action="test", code="nothing_arrived", reason=NOTHING_YET, required_roles=[])
    return [name for name in wanted if name != "test"], [held]


# A column map set against its last file: each column's state and example, and the actions on offer.
