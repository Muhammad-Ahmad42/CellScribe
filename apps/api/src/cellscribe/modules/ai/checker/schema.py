import json
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from cellscribe.modules.ai.checker.loose import has_loose_number
from cellscribe.modules.ai.checker.refusal import MAX_CHARS, OutputRefusedError, require_clean
from cellscribe.modules.ai.checker.render import render_segments
from cellscribe.modules.ai.types import Packet, Segment

MAX_SEGMENTS = 200


class NoteResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    segments: list[Segment] = Field(min_length=1, max_length=MAX_SEGMENTS)


RESPONSE_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "segments": {
            "type": "array",
            "minItems": 1,
            "maxItems": MAX_SEGMENTS,
            "items": {
                "type": "object",
                "properties": {
                    "kind": {"type": "string", "enum": ["text", "figure"]},
                    "text": {"type": "string", "maxLength": MAX_CHARS},
                    "fact_key": {"type": "string", "maxLength": 128},
                },
                "required": ["kind"],
                "propertyOrdering": ["kind", "text", "fact_key"],
            },
        }
    },
    "required": ["segments"],
}


def parse_response(raw: str | dict[str, Any], packet: Packet) -> list[Segment]:
    try:
        data = json.loads(raw) if isinstance(raw, str) else raw
        segments = NoteResponse.model_validate(data).segments
    except (ValueError, ValidationError) as exc:
        extra = isinstance(exc, ValidationError) and any(e["type"] == "extra_forbidden" for e in exc.errors())
        raise OutputRefusedError("unknown_key" if extra else "schema") from exc
    for seg in segments:
        if seg.kind == "figure" and packet.fact(seg.fact_key or "") is None:
            raise OutputRefusedError("unknown_key")
        if seg.kind == "text":
            require_clean(seg.text or "")
            if has_loose_number(seg.text or "", packet):
                raise OutputRefusedError("number")
    return segments


def accept_output(raw: str | dict[str, Any], packet: Packet) -> str:
    text = render_segments(parse_response(raw, packet), packet)
    require_clean(text)
    return text


# The model's response schema: text and figure segments, as a Pydantic model and as Gemini's JSON schema.
