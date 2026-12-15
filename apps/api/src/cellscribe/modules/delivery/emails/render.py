import re
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

from jinja2 import FileSystemLoader, StrictUndefined
from jinja2.sandbox import SandboxedEnvironment

TEMPLATES = Path(__file__).parent / "templates"
_CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")
HTML = SandboxedEnvironment(
    loader=FileSystemLoader(TEMPLATES), autoescape=True, undefined=StrictUndefined, keep_trailing_newline=True
)
TEXT = SandboxedEnvironment(
    loader=FileSystemLoader(TEMPLATES),
    autoescape=False,
    undefined=StrictUndefined,
    keep_trailing_newline=True,
)
FILES = {"M1": "m1", "M4": "m4", "M5": "m5", "M8": "m8", "M9": "m9", "M10": "m10"}
SUBJECTS = {
    "M1": "You're invited to CellScribe",
    "M4": "{title}",
    "M5": "{headline}",
    "M8": "{subject}",
    "M9": "A message is waiting in quarantine",
    "M10": "{headline}",
}
MAX_SUBJECT = 150


@dataclass(frozen=True)
class Rendered:
    subject: str
    text: str
    html: str


def clean(value: str) -> str:
    return _CONTROL.sub("", value)


def render(template: str, values: Mapping[str, object]) -> Rendered:
    if template not in FILES:
        raise KeyError(template)
    cleaned = {name: clean(value) if isinstance(value, str) else value for name, value in values.items()}
    name = FILES[template]
    subject = " ".join(SUBJECTS[template].format(**cleaned).split())[:MAX_SUBJECT]
    text = TEXT.get_template(f"{name}.txt").render(cleaned)
    return Rendered(subject, text, HTML.get_template(f"{name}.html").render(cleaned))


# The email assembly: Jinja2 sandbox, strict values, escaped HTML, control characters removed from text.
