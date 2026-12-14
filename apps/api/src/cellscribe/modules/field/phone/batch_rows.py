from typing import Any

from cellscribe.modules.field.phone.schemas_batch import RadioSample, ResultUpload

SERVING_FIELDS = {
    "pci": "pci",
    "rsrp": "rsrp_dbm",
    "rsrq": "rsrq_db",
    "sinr": "sinr_db",
    "band": "band",
    "arfcn": "arfcn",
    "tac": "tac",
    "cell_identity": "cell_identity",
    "csi_rsrp": "csi_rsrp_dbm",
    "csi_rsrq": "csi_rsrq_db",
    "csi_sinr": "csi_sinr_db",
    "cqi": "cqi",
    "timing_advance": "timing_advance",
}


def sample_row(item: RadioSample) -> dict[str, Any]:
    serving = item.serving
    row: dict[str, Any] = {
        "id": str(item.id),
        "taken_at": item.taken_at.isoformat(),
        "lat": item.lat,
        "lon": item.lon,
        "tech": item.rat,
        "point_id": str(item.point_id) if item.point_id else None,
        "accuracy_m": item.accuracy_m,
        "speed_mps": item.speed_mps,
        "mode": item.mode,
        "neighbours": [each.model_dump(mode="json") for each in item.neighbours],
    }
    for column, name in SERVING_FIELDS.items():
        row[column] = getattr(serving, name) if serving is not None else None
    return row


def result_row(item: ResultUpload) -> dict[str, Any]:
    row = item.model_dump(mode="json")
    row["replaced_by"] = str(item.replaced_by) if item.replaced_by else None
    return row


# Flattens the phone's items into the rows the one-statement inserts read.
