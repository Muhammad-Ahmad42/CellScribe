from types import ModuleType

from alembic import op
from alembic.script import ScriptDirectory

_CREATE = "CREATE FUNCTION"
_REPLACE = "CREATE OR REPLACE FUNCTION"


def earlier_module(revision: str) -> ModuleType:
    config = op.get_context().config
    if config is None:
        raise RuntimeError("the migration context carries no Alembic configuration")
    script = ScriptDirectory.from_config(config).get_revision(revision)
    if script is None:
        raise LookupError(f"no revision {revision!r}")
    return script.module


def as_replacement(body: str) -> str:
    if _REPLACE in body:
        return body
    if _CREATE not in body:
        raise LookupError("not a function definition")
    return body.replace(_CREATE, _REPLACE, 1)


def earlier_function(revision: str, constant: str) -> str:
    body = getattr(earlier_module(revision), constant, None)
    if not isinstance(body, str):
        raise LookupError(f"{revision}.{constant} is not a function definition")
    return as_replacement(body)


def edited_function(revision: str, constant: str, old: str, new: str) -> str:
    body = earlier_function(revision, constant)
    if body.count(old) != 1:
        raise LookupError(f"{revision}.{constant} does not hold the text to replace exactly once")
    return body.replace(old, new)


# Reads a function body from an earlier migration, so a downgrade restores it or an upgrade edits one line.
