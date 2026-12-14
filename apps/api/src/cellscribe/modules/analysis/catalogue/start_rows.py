from dataclasses import dataclass


@dataclass(frozen=True)
class CauseSeed:
    code: str
    family: str
    name: str
    position: int


@dataclass(frozen=True)
class SignatureSeed:
    code: str
    family: str
    name: str
    rule: dict[str, object]


def _value(kpi: str, op: str, value: float) -> dict[str, object]:
    return {"kpi": kpi, "op": op, "value": value}


def _versus(kpi: str, op: str, delta: float) -> dict[str, object]:
    return {"kpi": kpi, "op": op, "vs_normal": delta}


CAUSES: tuple[CauseSeed, ...] = (
    CauseSeed("x2_link_fault", "transport", "X2 link degraded", 1),
    CauseSeed("missing_neighbour", "mobility", "Missing neighbour relation", 1),
    CauseSeed("uplink_interference", "interference", "Uplink interference", 1),
    CauseSeed("third_party_interference", "interference", "Outside interference", 2),
    CauseSeed("cell_overload", "capacity", "Cell overload", 1),
    CauseSeed("core_congestion", "capacity", "Core congestion", 2),
    CauseSeed("site_power_loss", "power", "Site power loss", 1),
    CauseSeed("weak_coverage", "coverage", "Weak coverage", 1),
    CauseSeed("radio_unit_fault", "coverage", "Radio unit fault", 2),
    CauseSeed("access_overload", "accessibility", "Random access overload", 1),
    CauseSeed("parameter_mismatch", "accessibility", "Parameter mismatch", 2),
    CauseSeed("abnormal_release", "retainability", "Abnormal call release", 1),
)
SIGNATURES: tuple[SignatureSeed, ...] = (
    SignatureSeed(
        "x2_degradation",
        "transport",
        "X2 degradation",
        {
            "all": [
                _versus("pscell_change_sr", "lt", -10),
                _value("x2_setup_sr", "lt", 95),
                _versus("sgnb_add_sr", "lt", 0),
            ],
            "cause": "x2_link_fault",
        },
    ),
    SignatureSeed(
        "handover_failure_burst",
        "mobility",
        "Handover failure burst",
        {"all": [_value("ho_sr", "lt", 92), _value("call_drop_rate", "gt", 2)], "cause": "missing_neighbour"},
    ),
    SignatureSeed(
        "uplink_interference",
        "interference",
        "Uplink interference",
        {
            "all": [_value("ul_sinr", "lt", 3), _value("rrc_setup_sr", "lt", 97)],
            "cause": "uplink_interference",
        },
    ),
    SignatureSeed(
        "prb_saturation",
        "capacity",
        "PRB saturation",
        {
            "all": [_value("prb_utilisation", "gt", 90), _versus("dl_throughput", "lt", 0)],
            "cause": "cell_overload",
        },
    ),
    SignatureSeed(
        "drop_burst",
        "retainability",
        "Drop burst",
        {"all": [_value("call_drop_rate", "gt", 2), _versus("ho_sr", "lt", 0)], "cause": "abnormal_release"},
    ),
    SignatureSeed(
        "weak_coverage",
        "coverage",
        "Weak coverage",
        {"all": [_value("dl_rsrp", "lt", -110), _versus("dl_throughput", "lt", 0)], "cause": "weak_coverage"},
    ),
    SignatureSeed(
        "access_failure",
        "accessibility",
        "Access failure",
        {
            "all": [_value("rrc_setup_sr", "lt", 97), _value("accessibility", "lt", 98)],
            "cause": "access_overload",
        },
    ),
    SignatureSeed(
        "site_power_loss",
        "power",
        "Site power loss",
        {
            "all": [_value("availability", "lt", 90), _versus("rrc_setup_sr", "lt", 0)],
            "cause": "site_power_loss",
        },
    ),
)


# The starting cause types and fault signatures of a new workspace, from the fixtures; editable rows.
