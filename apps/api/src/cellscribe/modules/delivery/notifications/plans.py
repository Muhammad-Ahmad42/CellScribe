from collections.abc import Mapping
from dataclasses import dataclass

from cellscribe.core.authz.capabilities import Capability

SERVICE_EVENTS = frozenset({"report_late", "data_health_low", "parse_failed", "ai_spend_over"})


@dataclass(frozen=True)
class Plan:
    kind: str
    resource: tuple[str, str]
    audience: Capability
    key: str
    template: str | None = None
    preference: str | None = None
    event: str = ""


def _service(payload: Mapping[str, object], event: str) -> Plan:
    resource = {
        "report_late": ("report_late", f"{payload.get('source_id')}:{payload.get('day')}"),
        "data_health_low": ("data_health_low", str(payload.get("day"))),
        "parse_failed": ("parse_failed", str(payload.get("load_id"))),
        "ai_spend_over": ("ai_spend_over", str(payload.get("day"))),
    }[event]
    key = f"{event}:{resource[1]}"
    return Plan("service_alert", resource, Capability.SERVICE_HEALTH_READ, key, "M10", None, event)


def plan_for(payload: Mapping[str, object]) -> Plan | None:
    event = str(payload.get("event") or "")
    if event in SERVICE_EVENTS:
        return _service(payload, event)
    if "run_id" in payload:
        run = str(payload["run_id"])
        return Plan("analysis_finished", ("run", run), Capability.ANALYSES_READ, f"run:{run}")
    if "hold_id" in payload:
        hold = str(payload["hold_id"])
        return Plan(
            "quarantine_held",
            ("hold", hold),
            Capability.QUARANTINE_READ,
            f"hold:{hold}",
            "M9",
            "quarantine_held",
        )
    if "alert_rule_id" in payload:
        rule, day = str(payload["alert_rule_id"]), str(payload.get("day"))
        return Plan("alert", ("alert_rule", f"{rule}:{day}"), Capability.ANALYSES_READ, f"alert:{rule}:{day}")
    if payload.get("kind") == "audit_chain_broken":
        seq = str(payload.get("seq"))
        return Plan(
            "audit_chain_broken", ("audit_chain", seq), Capability.SERVICE_HEALTH_READ, f"chain:{seq}"
        )
    return None


# What each notify payload means: the notification kind, its resource, audience, dedupe key and email.
