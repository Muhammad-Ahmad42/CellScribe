from dataclasses import dataclass

from cellscribe.modules.agent.types import Rule, Settings


@dataclass(frozen=True)
class Verdict:
    approve: bool
    code: str | None = None


def is_inside(address: str, settings: Settings) -> bool:
    domain = address.rsplit("@", 1)[-1].strip().lower()
    return bool(domain) and domain in {each.lower() for each in settings.inside_domains}


def decide(email_type: str, confidence_pct: int, rule: Rule, settings: Settings, sender: str) -> Verdict:
    if email_type == "unknown":
        return Verdict(False, "unknown_type")
    if settings.autonomy == "observe":
        return Verdict(False, "observe_level")
    if confidence_pct < settings.confidence_floor:
        return Verdict(False, "low_confidence")
    if rule.rule not in ("send", "approve"):
        return Verdict(False, "hand_over_rule")
    if not is_inside(sender, settings):
        return Verdict(False, "outside_sender")
    return Verdict(True)


# Release rules in code: an inside sender, a known type and a confident answer reach a draft.
