import re

from cellscribe.core.db.values import HOLD_REASONS
from cellscribe.modules.intake.gate.reasons import ORDER, VERDICT_REASONS
from cellscribe.modules.intake.gate.settings import GateSettings, load_gate_settings
from cellscribe.tests.contract_text import OPENAPI

HOLD = (OPENAPI / "schemas" / "hold-reason.yaml").read_text(encoding="utf-8")
CHECKS = (OPENAPI / "schemas" / "quarantine-checks.yaml").read_text(encoding="utf-8")


def enum_after(text: str, marker: str) -> set[str]:
    body = text.split(marker, 1)[1].split("enum:", 1)[1]
    found = re.match(r"\s*\[([^\]]*)\]", body)
    if found:
        return {item.strip() for item in found.group(1).split(",")}
    return {line.strip()[2:] for line in body.splitlines()[1:] if line.strip().startswith("- ")} - {""}


def test_every_hold_reason_the_gate_can_write_is_in_the_contract_and_the_database() -> None:
    contract = enum_after(HOLD, "HoldReason:")
    assert set(ORDER) <= contract
    assert contract == set(HOLD_REASONS)
    assert set(VERDICT_REASONS.values()) <= contract


def test_the_attachment_verdicts_the_gate_writes_are_the_contracts() -> None:
    contract = enum_after(CHECKS.split("verdict:", 1)[1], "type: string")
    assert contract == {"allowed", *VERDICT_REASONS}


def test_the_limits_default_to_twenty_and_two_hundred_and_read_the_environment() -> None:
    assert load_gate_settings({}) == GateSettings(sender_limit=20, workspace_limit=200)
    found = load_gate_settings({"CELLSCRIBE_GATE_SENDER_LIMIT": "3", "CELLSCRIBE_GATE_WORKSPACE_LIMIT": "9"})
    assert (found.sender_limit, found.workspace_limit) == (3, 9)


# Gate checks against the contract: hold reasons, verdicts and the limit settings.
