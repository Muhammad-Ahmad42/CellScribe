import re
from typing import Any

from fastapi.routing import APIRoute
from starlette.routing import Match
from starlette.types import Scope

DEVICE_SHAPE = re.compile(rb"^bearer [A-Za-z0-9_-]{43}$", re.IGNORECASE)


def carries_device_token(scope: Scope) -> bool:
    for name, value in scope.get("headers", []):
        if name == b"authorization":
            return DEVICE_SHAPE.match(value) is not None
    return False


class DeviceRoute(APIRoute):
    def matches(self, scope: Scope) -> tuple[Match, Any]:
        found = super().matches(scope)
        if found[0] == Match.FULL and not carries_device_token(scope):
            return Match.NONE, {}
        return found


# A route that answers only a request with a device token, so the web's route on the same path keeps the rest.
