import os
from collections.abc import Mapping
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr

LOOPBACK = frozenset({"127.0.0.1", "localhost", "::1"})


class MailSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    host: str = Field(min_length=1)
    port: int = Field(ge=1, le=65535)
    security: Literal["none", "starttls", "tls"]
    sender: str = Field(min_length=3)
    username: str | None = None
    password: SecretStr | None = None
    timeout_seconds: int = Field(default=30, ge=1, le=120)
    web_address: str = Field(min_length=1)

    def refused_plain(self) -> bool:
        return self.security == "none" and self.host not in LOOPBACK


def load_mail_settings(environ: Mapping[str, str] | None = None) -> MailSettings:
    source = os.environ if environ is None else environ
    found = MailSettings.model_validate(
        {
            "host": source.get("CELLSCRIBE_MAIL_HOST"),
            "port": source.get("CELLSCRIBE_MAIL_PORT"),
            "security": source.get("CELLSCRIBE_MAIL_SECURITY"),
            "sender": source.get("CELLSCRIBE_MAIL_FROM"),
            "username": source.get("CELLSCRIBE_MAIL_USERNAME") or None,
            "password": source.get("CELLSCRIBE_MAIL_PASSWORD") or None,
            "timeout_seconds": source.get("CELLSCRIBE_MAIL_TIMEOUT_SECONDS", "30"),
            "web_address": source.get("CELLSCRIBE_WEB_ADDRESS"),
        }
    )
    if found.refused_plain():
        raise ValueError("plain SMTP is allowed only to a loopback address")
    return found


# Mail settings from the environment: host, port, security, sender, login, timeout and the web address.
