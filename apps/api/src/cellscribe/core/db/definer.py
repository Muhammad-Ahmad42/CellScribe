import re
from collections.abc import Sequence

DEFINER_ROLE = "cs_definer"
CALLER_ROLES = frozenset({"cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_definer"})
SEARCH_PATH = "SET search_path = pg_catalog, core, pg_temp"

_SIGNATURE = re.compile(r"^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*\([a-z0-9_, \[\]]*\)$")


def _checked(signature: str) -> str:
    if not _SIGNATURE.fullmatch(signature):
        raise ValueError(f"expected schema.function(argument types), got {signature!r}")
    return signature


def execute_grants(signature: str, roles: Sequence[str]) -> list[str]:
    name = _checked(signature)
    unknown = set(roles) - CALLER_ROLES
    if unknown:
        raise ValueError(f"unknown roles: {sorted(unknown)}")
    statements = [f"REVOKE ALL ON FUNCTION {name} FROM PUBLIC"]
    if roles:
        statements.append(f"GRANT EXECUTE ON FUNCTION {name} TO {', '.join(roles)}")
    return statements


def hand_to_definer(signature: str, roles: Sequence[str]) -> list[str]:
    name = _checked(signature)
    return [*execute_grants(name, roles), f"ALTER FUNCTION {name} OWNER TO {DEFINER_ROLE}"]


# Statements that close a definer function to PUBLIC, grant it to named roles and hand it to cs_definer.
