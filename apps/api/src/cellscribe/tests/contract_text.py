import re
from pathlib import Path

OPENAPI = Path(__file__).resolve().parents[5] / "packages" / "contracts" / "openapi"
_KEY = re.compile(r"^([a-z_]+):")


def _depth(line: str) -> int:
    return len(line) - len(line.lstrip(" -"))


def block(text: str, marker: str, depth: int) -> list[str]:
    lines = text.splitlines()
    start = next(i for i, line in enumerate(lines) if line.strip() == marker and _depth(line) == depth)
    found: list[str] = []
    for line in lines[start + 1 :]:
        if line.strip() and _depth(line) <= depth:
            break
        found.append(line)
    return found


def keys_at(lines: list[str], depth: int) -> set[str]:
    found = set()
    for line in lines:
        matched = _KEY.match(line.lstrip(" -"))
        if matched and _depth(line) == depth:
            found.add(matched.group(1))
    return found


def schema_keys(file_name: str) -> tuple[set[str], set[str]]:
    text = (OPENAPI / "schemas" / file_name).read_text(encoding="utf-8")
    required = {line.strip()[2:] for line in block(text, "required:", 2) if line.strip().startswith("- ")}
    return required, keys_at(block(text, "properties:", 2), 4)


def example_text(tier: str) -> str:
    return (OPENAPI / "examples" / f"me-{tier}-release.yaml").read_text(encoding="utf-8")


def flow_list_after(text: str, anchor: str) -> list[str]:
    tail = text.split(anchor, 1)[1].split("capabilities:", 1)[1]
    inside = tail.split("[", 1)[1].split("]", 1)[0]
    return [item.strip() for item in inside.split(",") if item.strip()]


def flow_map_after(text: str, anchor: str) -> dict[str, bool]:
    inside = text.split(anchor, 1)[1].split("{", 1)[1].split("}", 1)[0]
    pairs = (item.split(":") for item in inside.split(",") if item.strip())
    return {name.strip(): value.strip() == "true" for name, value in pairs}


# Reads the contract's /v1/me schemas and example as plain text, since the API carries no YAML parser.
