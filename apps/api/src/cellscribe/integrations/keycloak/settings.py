import os
from collections.abc import Mapping

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator

CLIENT_ID_VARIABLE = "CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_ID"
CREDENTIAL_VARIABLE = "CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_SECRET"
ADMIN_URL_VARIABLE = "CELLSCRIBE_KEYCLOAK_ADMIN_URL"
ISSUER_VARIABLE = "CELLSCRIBE_OIDC_ISSUER"
REALM_MARK = "/realms/"


class KeycloakSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    client_id: str = Field(min_length=1)
    secret: SecretStr = Field(min_length=1)
    admin_url: str = Field(min_length=1)
    issuer: str = Field(min_length=1)

    @field_validator("admin_url", "issuer")
    @classmethod
    def web_address(cls, value: str) -> str:
        if not value.startswith(("https://", "http://")):
            raise ValueError("must be an http or https address")
        return value.rstrip("/")

    @property
    def realm(self) -> str:
        return self.issuer.rsplit(REALM_MARK, 1)[1].strip("/")


def load_keycloak_settings(environ: Mapping[str, str] | None = None) -> KeycloakSettings:
    source = os.environ if environ is None else environ
    return KeycloakSettings.model_validate(
        {
            "client_id": source.get(CLIENT_ID_VARIABLE),
            "secret": source.get(CREDENTIAL_VARIABLE),
            "admin_url": source.get(ADMIN_URL_VARIABLE),
            "issuer": source.get(ISSUER_VARIABLE),
        }
    )


# Keycloak sync settings from the environment: the confidential client's ID and secret, the internal URL.
