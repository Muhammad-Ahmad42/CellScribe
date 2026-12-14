import os
from collections.abc import Mapping

from pydantic import BaseModel, ConfigDict, Field

SENDER_VARIABLE = "CELLSCRIBE_GATE_SENDER_LIMIT"
WORKSPACE_VARIABLE = "CELLSCRIBE_GATE_WORKSPACE_LIMIT"
GATE_SERVICE = "gate_settings"
WINDOW_SECONDS = 3600


class GateSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    sender_limit: int = Field(default=20, ge=1, le=100_000)
    workspace_limit: int = Field(default=200, ge=1, le=1_000_000)


def load_gate_settings(environ: Mapping[str, str] | None = None) -> GateSettings:
    source = os.environ if environ is None else environ
    found = {"sender_limit": source.get(SENDER_VARIABLE), "workspace_limit": source.get(WORKSPACE_VARIABLE)}
    return GateSettings.model_validate({key: value for key, value in found.items() if value})


# The gate's limits per hour: 20 emails per sender and 200 per workspace unless set.
