import os
import re
from collections.abc import Mapping
from dataclasses import dataclass

from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemExtras, ProblemType

SERVER_NAME_VARIABLE = "CELLSCRIBE_FIELD_SERVER_NAME"
CLIENT_VARIABLE = "CELLSCRIBE_FIELD_CLIENT_ID"
MIN_VERSION_VARIABLE = "CELLSCRIBE_FIELD_MIN_APP_VERSION"
APP_TOO_OLD = ProblemType("/problems/app-too-old", "Update the app", 426)
SEMVER = re.compile(r"^(\d{1,6})\.(\d{1,6})\.(\d{1,6})$")


@dataclass(frozen=True)
class FieldApp:
    server_name: str
    client_id: str
    min_app_version: str


def version_key(value: str) -> tuple[int, int, int] | None:
    found = SEMVER.fullmatch(value)
    if found is None:
        return None
    return int(found.group(1)), int(found.group(2)), int(found.group(3))


def load_field_app(environ: Mapping[str, str] | None = None) -> FieldApp | None:
    source = os.environ if environ is None else environ
    name = source.get(SERVER_NAME_VARIABLE, "").strip()
    client = source.get(CLIENT_VARIABLE, "").strip()
    floor = source.get(MIN_VERSION_VARIABLE, "").strip()
    if not name or not client or version_key(floor) is None:
        return None
    return FieldApp(name, client, floor)


def field_app_or_404() -> FieldApp:
    found = load_field_app()
    if found is None:
        raise ProblemError(NOT_FOUND)
    return found


def check_app_version(app: FieldApp, sent: str) -> None:
    sent_key, floor = version_key(sent), version_key(app.min_app_version)
    if sent_key is None or floor is None or sent_key < floor:
        raise ProblemError(
            APP_TOO_OLD,
            f"This server needs version {app.min_app_version} or later.",
            extras=ProblemExtras(min_app_version=app.min_app_version),
        )


# The field app's server settings from the environment (name, public client, version floor) and the 426 check.
