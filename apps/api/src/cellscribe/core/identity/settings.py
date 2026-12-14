import os
from collections.abc import Mapping

from pydantic import BaseModel, ConfigDict, Field, field_validator

from cellscribe.core.config import split_list

ISSUER_VARIABLE = "CELLSCRIBE_OIDC_ISSUER"
JWKS_URL_VARIABLE = "CELLSCRIBE_OIDC_JWKS_URL"
AUDIENCE_VARIABLE = "CELLSCRIBE_OIDC_AUDIENCE"
CLIENTS_VARIABLE = "CELLSCRIBE_OIDC_CLIENTS"
LEEWAY_VARIABLE = "CELLSCRIBE_OIDC_LEEWAY_SECONDS"
JWKS_CACHE_VARIABLE = "CELLSCRIBE_OIDC_JWKS_CACHE_SECONDS"
MFA_ACR_VARIABLE = "CELLSCRIBE_OIDC_MFA_ACR_VALUES"
PLATFORM_PROVIDERS_VARIABLE = "CELLSCRIBE_OIDC_PLATFORM_PROVIDERS"

WEB_SCHEMES = ("https://", "http://")
SINGLE_FACTOR_ACR_VALUES = frozenset({"0", "1"})


class IdentitySettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    issuer: str = Field(min_length=1)
    jwks_url: str = Field(min_length=1)
    audience: str = Field(min_length=1)
    allowed_clients: tuple[str, ...] = Field(min_length=1)
    leeway_seconds: int = Field(ge=0, le=300)
    jwks_cache_seconds: int = Field(ge=60, le=86_400)
    mfa_acr_values: tuple[str, ...]
    platform_providers: tuple[str, ...]

    @field_validator("issuer", "jwks_url")
    @classmethod
    def web_address(cls, value: str) -> str:
        if not value.startswith(WEB_SCHEMES):
            raise ValueError("must be an http or https address")
        return value

    @field_validator("mfa_acr_values")
    @classmethod
    def second_factor_levels(cls, value: tuple[str, ...]) -> tuple[str, ...]:
        weak = sorted(set(value) & SINGLE_FACTOR_ACR_VALUES)
        if weak:
            raise ValueError(f"acr values {', '.join(weak)} do not mean a second factor")
        return value


def load_identity_settings(environ: Mapping[str, str] | None = None) -> IdentitySettings:
    source = os.environ if environ is None else environ
    return IdentitySettings.model_validate(
        {
            "issuer": source.get(ISSUER_VARIABLE),
            "jwks_url": source.get(JWKS_URL_VARIABLE),
            "audience": source.get(AUDIENCE_VARIABLE),
            "allowed_clients": split_list(source.get(CLIENTS_VARIABLE)),
            "leeway_seconds": source.get(LEEWAY_VARIABLE),
            "jwks_cache_seconds": source.get(JWKS_CACHE_VARIABLE),
            "mfa_acr_values": split_list(source.get(MFA_ACR_VARIABLE)),
            "platform_providers": split_list(source.get(PLATFORM_PROVIDERS_VARIABLE, "")),
        }
    )


# Token check settings from the environment: the pinned issuer, the key set address, audience and clients.
