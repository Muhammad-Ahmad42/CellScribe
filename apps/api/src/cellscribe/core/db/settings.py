import os
from collections.abc import Mapping
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import URL

Login = Literal["app", "migrator", "support", "scheduler", "operator"]

LOGIN_ROLES: Mapping[Login, str] = {
    "app": "cs_app",
    "migrator": "cs_migrator",
    "support": "cs_support",
    "scheduler": "cs_scheduler",
    "operator": "cs_operator",
}

HOST_VARIABLE = "CELLSCRIBE_DATABASE_HOST"
PORT_VARIABLE = "CELLSCRIBE_DATABASE_PORT"
NAME_VARIABLE = "CELLSCRIBE_DATABASE_NAME"


def password_variable(login: Login) -> str:
    return f"CELLSCRIBE_DATABASE_{login.upper()}_PASSWORD"


class DatabaseSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    host: str = Field(min_length=1)
    port: int = Field(ge=1, le=65535)
    name: str = Field(min_length=1)
    user: str = Field(min_length=1)
    password: SecretStr = Field(min_length=1)


def load_database_settings(login: Login, environ: Mapping[str, str] | None = None) -> DatabaseSettings:
    source = os.environ if environ is None else environ
    return DatabaseSettings.model_validate(
        {
            "host": source.get(HOST_VARIABLE),
            "port": source.get(PORT_VARIABLE),
            "name": source.get(NAME_VARIABLE),
            "user": LOGIN_ROLES[login],
            "password": source.get(password_variable(login)),
        }
    )


def database_url(settings: DatabaseSettings) -> URL:
    return URL.create(
        "postgresql+psycopg",
        username=settings.user,
        password=settings.password.get_secret_value(),
        host=settings.host,
        port=settings.port,
        database=settings.name,
    )


# Reads one database login from the environment; every value is required and no password has a default.
