import os
import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field

from pydantic import BaseModel, ConfigDict, Field, SecretStr, model_validator

KEY_ID_PATTERN = r"^[a-z0-9][a-z0-9-]{0,63}$"
KEY_ID_VARIABLE = "CELLSCRIBE_HOOK_KEY_ID"
SIGNING_KEY_VARIABLE = "CELLSCRIBE_HOOK_SECRET"
PREVIOUS_KEY_ID_VARIABLE = "CELLSCRIBE_HOOK_PREVIOUS_KEY_ID"
PREVIOUS_KEY_VARIABLE = "CELLSCRIBE_HOOK_PREVIOUS_SECRET"
WORKSPACE_LIMIT_VARIABLE = "CELLSCRIBE_HOOK_WORKSPACE_LIMIT"
RECIPIENT_LIMIT_VARIABLE = "CELLSCRIBE_HOOK_RECIPIENT_LIMIT"
WINDOW_VARIABLE = "CELLSCRIBE_HOOK_WINDOW_SECONDS"
MIN_SECRET_BYTES = 32


class HookSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    key_id: str = Field(pattern=KEY_ID_PATTERN)
    secret: SecretStr
    previous_key_id: str = Field(pattern=r"^([a-z0-9][a-z0-9-]{0,63})?$")
    previous_secret: SecretStr
    workspace_limit: int = Field(ge=1)
    recipient_limit: int = Field(ge=1)
    window_seconds: int = Field(ge=1, le=86400)

    @model_validator(mode="after")
    def keys_are_sound(self) -> "HookSettings":
        for secret in (self.secret, self.previous_secret):
            size = len(secret.get_secret_value().encode())
            if size and size < MIN_SECRET_BYTES:
                raise ValueError("a hook secret is at least 32 bytes")
        if not self.secret.get_secret_value():
            raise ValueError("the current hook secret is required")
        if bool(self.previous_key_id) != bool(self.previous_secret.get_secret_value()):
            raise ValueError("the previous key needs both its ID and its secret, or neither")
        if self.previous_key_id == self.key_id:
            raise ValueError("the two hook key IDs differ")
        return self

    def secrets_by_id(self) -> dict[str, bytes]:
        found = {self.key_id: self.secret.get_secret_value().encode()}
        if self.previous_key_id:
            found[self.previous_key_id] = self.previous_secret.get_secret_value().encode()
        return found


@dataclass(frozen=True)
class HookRuntime:
    settings: HookSettings
    clock: Callable[[], float] = field(default=time.time)


def load_hook_settings(environ: Mapping[str, str] | None = None) -> HookSettings:
    source = os.environ if environ is None else environ
    return HookSettings.model_validate(
        {
            "key_id": source.get(KEY_ID_VARIABLE),
            "secret": source.get(SIGNING_KEY_VARIABLE),
            "previous_key_id": source.get(PREVIOUS_KEY_ID_VARIABLE, ""),
            "previous_secret": source.get(PREVIOUS_KEY_VARIABLE, ""),
            "workspace_limit": source.get(WORKSPACE_LIMIT_VARIABLE),
            "recipient_limit": source.get(RECIPIENT_LIMIT_VARIABLE),
            "window_seconds": source.get(WINDOW_VARIABLE),
        }
    )


def load_hook(environ: Mapping[str, str] | None = None) -> HookRuntime:
    return HookRuntime(load_hook_settings(environ))


# Hook settings from the environment: the signing keys, current and previous, and the rate limits.
