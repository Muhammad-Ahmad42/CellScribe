import asyncio
from collections.abc import Mapping
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import CursorResult, text
from sqlalchemy.exc import DBAPIError

from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration.harness import Database, sessions, sqlstate


@dataclass(frozen=True)
class As:
    login: str = "cs_app"
    workspace: UUID | None = None
    user: UUID | None = None


@dataclass(frozen=True)
class Refused:
    sqlstate: str | None


def refusal(value: object) -> str | None:
    return value.sqlstate if isinstance(value, Refused) else None


async def _run(database: Database, statement: str, params: Mapping[str, object], who: As) -> object:
    try:
        async with (
            sessions(database, who.login) as pool,
            open_transaction(pool, workspace_id=who.workspace, user_id=who.user) as session,
        ):
            result = await session.execute(text(statement), dict(params))
            if isinstance(result, CursorResult) and not result.returns_rows:
                return result.rowcount
            return [tuple(row) for row in result.all()]
    except DBAPIError as error:
        return Refused(sqlstate(error))


def run(
    database: Database, statement: str, params: Mapping[str, object] | None = None, who: As = As()
) -> object:
    return asyncio.run(_run(database, statement, params or {}, who))


def scalar(
    database: Database, statement: str, params: Mapping[str, object] | None = None, who: As = As()
) -> object:
    found = run(database, statement, params, who)
    if isinstance(found, list) and len(found) == 1 and len(found[0]) == 1:
        return found[0][0]
    return found


# Runs one statement as a login under a tenancy context and returns its rows, its value or the refusal.
