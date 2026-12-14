from datetime import datetime

from pydantic import BaseModel, ConfigDict


class IdentityClaims(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    issuer: str
    subject: str
    client: str
    email: str
    email_verified: bool
    name: str | None
    auth_time: datetime | None
    acr: str | None
    amr: tuple[str, ...]
    identity_provider: str | None
    expires_at: datetime | None = None


class TokenRejectedError(Exception):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


# The verified identity a service receives, frozen, and the error a refused token raises.
