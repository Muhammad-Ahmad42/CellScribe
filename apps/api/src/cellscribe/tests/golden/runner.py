import asyncio
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from cellscribe.integrations.model_gateway.recorded import RecordedGateway
from cellscribe.integrations.model_gateway.recording import RecordingGateway
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.types import ModelReply, ModelRequest
from cellscribe.modules.ai.checker import RESPONSE_JSON_SCHEMA, OutputRefusedError, accept_output, check_text
from cellscribe.modules.ai.notes.prompt import INSTRUCTION, build_prompt
from cellscribe.modules.ai.types import Packet

FOLDER = Path(__file__).parent
PLACEHOLDERS = ("{cell}", "{site}", "{kpi}")


@dataclass(frozen=True)
class Result:
    name: str
    outcome: str
    code: str | None = None
    matched: int = 0
    total: int = 0
    held: int = 0
    replayed: bool = True


def load_set() -> dict[str, Any]:
    data = json.loads((FOLDER / "cases.json").read_text(encoding="utf-8"))
    return data if isinstance(data, dict) else {}


def packet_of(facts: list[dict[str, Any]]) -> Packet:
    return Packet.model_validate({"facts": facts, "identifiers": PLACEHOLDERS})


def replay(directory: Path, request: ModelRequest, answer: dict[str, Any]) -> str:
    script = ScriptedGateway([ModelReply(json.dumps(answer), 100, 20, "golden", None, 0)], "golden")
    asyncio.run(RecordingGateway(script, directory).complete(request))
    return asyncio.run(RecordedGateway(directory, "golden").complete(request)).text


def run_model(packet: Packet, answer: dict[str, Any], directory: Path) -> Result:
    request = ModelRequest(INSTRUCTION, build_prompt(packet), RESPONSE_JSON_SCHEMA)
    raw = replay(directory, request, answer)
    try:
        text = accept_output(raw, packet)
    except OutputRefusedError as refused:
        return Result("", "refused", refused.code)
    checked = check_text(text, packet)
    outcome = "accepted" if checked.ok else "unverified"
    return Result("", outcome, None, checked.matched, checked.total)


def run_edit(packet: Packet, text: str) -> Result:
    checked = check_text(text, packet, hold=True)
    return Result("", "held", None, checked.matched, checked.total, len(checked.held))


def run_case(case: dict[str, Any], facts: dict[str, Any], directory: Path) -> Result:
    packet = packet_of(facts[case["facts"]])
    found = run_edit(packet, case["edit"]) if "edit" in case else run_model(packet, case["model"], directory)
    return Result(case["name"], found.outcome, found.code, found.matched, found.total, found.held)


def run_all(directory: Path) -> list[Result]:
    data = load_set()
    return [run_case(each, data["facts"], directory) for each in data["cases"]]


def agrees(result: Result, expect: dict[str, Any]) -> bool:
    if result.outcome != expect["outcome"]:
        return False
    if expect["outcome"] == "refused":
        return bool(result.code == expect["code"])
    held = expect.get("held", result.held)
    return (result.matched, result.total, result.held) == (expect["matched"], expect["total"], held)


def scores(results: list[Result]) -> dict[str, float]:
    cases = {each["name"]: each["expect"] for each in load_set()["cases"]}
    pick = {
        "refusal_agreement": [r for r in results if cases[r.name]["outcome"] == "refused"],
        "edit_agreement": [r for r in results if cases[r.name]["outcome"] == "held"],
    }
    found = {key: sum(agrees(r, cases[r.name]) for r in rows) / len(rows) for key, rows in pick.items()}
    found["accepted_with_unverified_number"] = float(sum(r.outcome == "unverified" for r in results))
    found["recorded_replay"] = sum(r.replayed for r in results) / len(results)
    return found


def baseline() -> dict[str, float]:
    return {key: float(value) for key, value in json.loads((FOLDER / "baseline.json").read_text()).items()}


# Runs each golden case through the real prompt, the recording writer, the recorded player and the checker.
