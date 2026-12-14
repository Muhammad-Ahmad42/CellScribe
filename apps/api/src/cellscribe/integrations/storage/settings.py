import os
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator

from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage

DRIVER_VARIABLE = "CELLSCRIBE_STORAGE_DRIVER"
ROOT_VARIABLE = "CELLSCRIBE_STORAGE_ROOT"
SIGNING_KEY_VARIABLE = "CELLSCRIBE_STORAGE_SIGNING_KEY"


class StorageSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    driver: Literal["local"]
    root: str = Field(min_length=1)
    signing_key: SecretStr = Field(min_length=32)

    @field_validator("root")
    @classmethod
    def absolute(cls, value: str) -> str:
        if not Path(value).is_absolute():
            raise ValueError("the storage root is an absolute path")
        return value


@dataclass(frozen=True)
class StorageRuntime:
    storage: Storage
    signer: LinkSigner


def load_storage_settings(environ: Mapping[str, str] | None = None) -> StorageSettings:
    source = os.environ if environ is None else environ
    return StorageSettings.model_validate(
        {
            "driver": source.get(DRIVER_VARIABLE),
            "root": source.get(ROOT_VARIABLE),
            "signing_key": source.get(SIGNING_KEY_VARIABLE),
        }
    )


def build_storage(settings: StorageSettings) -> StorageRuntime:
    signer = LinkSigner(settings.signing_key.get_secret_value().encode())
    return StorageRuntime(LocalStorage(Path(settings.root)), signer)


def load_storage(environ: Mapping[str, str] | None = None) -> StorageRuntime:
    return build_storage(load_storage_settings(environ))


# Storage settings from the environment: the driver (local disk for now), its root and the link signing key.
