import os
from collections.abc import Mapping
from ipaddress import IPv4Network, IPv6Network
from typing import Literal

from pydantic import BaseModel, ConfigDict

Environment = Literal["development", "test", "production"]
Network = IPv4Network | IPv6Network

ENVIRONMENT_VARIABLE = "CELLSCRIBE_ENVIRONMENT"
DOCS_VARIABLE = "CELLSCRIBE_API_DOCS"
FORWARDERS_VARIABLE = "CELLSCRIBE_TRUSTED_FORWARDERS"


def split_list(value: str | None) -> list[str] | None:
    if value is None:
        return None
    return [item.strip() for item in value.split(",") if item.strip()]


class Settings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    environment: Environment
    docs_enabled: bool = False
    trusted_forwarders: tuple[Network, ...]


def load_settings(environ: Mapping[str, str] | None = None) -> Settings:
    source = os.environ if environ is None else environ
    return Settings.model_validate(
        {
            "environment": source.get(ENVIRONMENT_VARIABLE),
            "docs_enabled": source.get(DOCS_VARIABLE, "false"),
            "trusted_forwarders": split_list(source.get(FORWARDERS_VARIABLE)),
        }
    )


# Reads the API settings once at start-up, refusing a missing environment, forwarder list or unknown values.
