import re
from dataclasses import dataclass

MAX_VALUE = (1 << 63) - 1
CURSOR = re.compile(r"^([0-9]{1,19}):([0-9]{1,19})$")


@dataclass(frozen=True, order=True)
class Cursor:
    xact_id: int
    id: int

    def text(self) -> str:
        return f"{self.xact_id}:{self.id}"


def parse_cursor(value: str | None) -> Cursor | None:
    if value is None:
        return None
    found = CURSOR.fullmatch(value.strip())
    if found is None:
        return None
    xact_id, row_id = int(found.group(1)), int(found.group(2))
    if not (0 < xact_id <= MAX_VALUE and 0 < row_id <= MAX_VALUE):
        return None
    return Cursor(xact_id, row_id)


# The stream's message ID: the outbox row's transaction and row IDs, "<xact_id>:<id>" as the contract shows.
