from datetime import datetime
from typing import Literal, cast
from uuid import UUID

from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.schemas_common import CellRef, Rat, TestKind
from cellscribe.modules.field.web.schemas_session import (
    RadioReading,
    ResultFailure,
    SessionPoint,
    SessionResult,
)

Unit = Literal["Mbps", "ms", "s"]
UNITS = {"download": "Mbps", "upload": "Mbps", "latency": "ms", "web": "s"}
NO_CONNECTION = "no_connection"


def matched_cell(places: list[CellPlace], pci: object, band: object) -> CellRef | None:
    for place in places:
        if pci is not None and place.pci == pci and (band is None or place.band in (None, band)):
            return CellRef(id=place.id, name=place.name)
    return None


def reading(raw: tuple[object, ...], places: list[CellPlace]) -> RadioReading:
    tech, pci, band, rsrp, rsrq, sinr = raw
    return RadioReading(
        cell=matched_cell(places, pci, band),
        rat=cast(Rat, tech or "LTE"),
        pci=cast("int | None", pci),
        band=cast("str | None", band),
        rsrp_dbm=cast("float | None", rsrp),
        rsrq_db=cast("float | None", rsrq),
        sinr_db=cast("float | None", sinr),
    )


def point_views(
    rows: list[tuple[object, ...]],
    serving: dict[UUID, tuple[object, ...]],
    places: list[CellPlace],
    opened: datetime,
) -> list[SessionPoint]:
    views = []
    for point_id, number, lat, lon, accuracy, taken in rows:
        seen = serving.get(cast(UUID, point_id))
        views.append(
            SessionPoint(
                id=cast(UUID, point_id),
                number=cast(int, number),
                lat=cast("float | None", lat),
                lon=cast("float | None", lon),
                accuracy_m=cast("float | None", accuracy),
                at=cast("datetime | None", taken) or opened,
                serving=None if seen is None else reading(seen, places),
            )
        )
    return views


def failure_of(reason: object) -> ResultFailure:
    if reason == NO_CONNECTION:
        return ResultFailure(code="no_connection", text="There was no connection.")
    return ResultFailure(code="did_not_finish", text="The test did not finish.")


def result_view(raw: tuple[object, ...]) -> SessionResult:
    result_id, point_id, kind, value, unit, jitter, started, ended, lat, lon, state, reason = raw
    return SessionResult(
        id=cast(UUID, result_id),
        point_id=cast("UUID | None", point_id),
        test=cast(TestKind, kind),
        value=None if state == "stopped" else cast("float | None", value),
        unit=cast(Unit, unit or UNITS[cast(str, kind)]),
        jitter_ms=cast("float | None", jitter),
        at=cast(datetime, ended or started),
        lat=cast("float | None", lat),
        lon=cast("float | None", lon),
        failure=failure_of(reason) if state == "stopped" else None,
    )


# Builds K14's points, radio readings and results from session rows, with cells matched by PCI and band.
