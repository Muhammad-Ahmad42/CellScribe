from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

from sqlalchemy import event
from sqlalchemy.engine import Connection, Engine

AUDIT = "INSERT INTO audit.event"
TAIL_ALLOWED = ("UPDATE core.idempotency",)


class Trace:
    def __init__(self) -> None:
        self.live: dict[int, list[str]] = {}
        self.done: list[list[str]] = []

    def start(self, conn: Connection) -> None:
        self.live[id(conn)] = []

    def run(self, conn: Connection, *rest: Any) -> None:
        self.live.setdefault(id(conn), []).append(" ".join(str(rest[1]).split()))

    def end(self, conn: Connection) -> None:
        found = self.live.pop(id(conn), None)
        if found:
            self.done.append(found)

    def audits(self) -> int:
        return sum(1 for each in self.done for statement in each if AUDIT in statement)

    def late(self) -> list[str]:
        found: list[str] = []
        for each in self.done:
            marks = [i for i, statement in enumerate(each) if AUDIT in statement]
            if marks:
                found += [s[:90] for s in each[marks[-1] + 1 :] if not s.startswith(TAIL_ALLOWED)]
        return found


@contextmanager
def traced() -> Iterator[Trace]:
    trace = Trace()
    pairs = (
        ("before_cursor_execute", trace.run),
        ("begin", trace.start),
        ("commit", trace.end),
        ("rollback", trace.end),
    )
    for name, listener in pairs:
        event.listen(Engine, name, listener)
    try:
        yield trace
    finally:
        for name, listener in pairs:
            event.remove(Engine, name, listener)


# Records the SQL of each engine transaction, so a test can see what runs after an audit event.
