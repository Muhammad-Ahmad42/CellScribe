from __future__ import annotations

import os
from collections.abc import Mapping
from datetime import datetime
from pathlib import Path

from cellscribe.core.licence.models import LicenceState, LicenceStatus
from cellscribe.core.licence.verify import verify_licence

PATH_VARIABLE = "CELLSCRIBE_LICENCE_PATH"
PUBLIC_KEY_VARIABLE = "CELLSCRIBE_LICENCE_PUBLIC_KEY"


def read_licence(environ: Mapping[str, str] | None = None, now: datetime | None = None) -> LicenceStatus:
    source = os.environ if environ is None else environ
    path = source.get(PATH_VARIABLE, "").strip()
    if not path:
        return LicenceStatus(state=LicenceState.MISSING, reason=f"{PATH_VARIABLE} is not set.")
    public_key = source.get(PUBLIC_KEY_VARIABLE, "").strip()
    if not public_key:
        return LicenceStatus(state=LicenceState.INVALID, reason=f"{PUBLIC_KEY_VARIABLE} is not set.")
    try:
        raw = Path(path).read_bytes()
    except OSError:
        return LicenceStatus(state=LicenceState.MISSING, reason="The licence file cannot be read.")
    return verify_licence(raw, public_key, now)


# Reads the licence file named in the environment and returns its status and limits; J18 routes call this.
