import logging
from collections.abc import Mapping

import psycopg
from sqlalchemy.exc import DBAPIError

from cellscribe.core.problems import (
    BAD_INPUT,
    FORBIDDEN,
    INTERNAL,
    NOT_FOUND,
    UNAVAILABLE,
    ProblemError,
    ProblemType,
    problem_type_for_status,
)

logger = logging.getLogger("cellscribe.database")

RETRY_AFTER_SECONDS = "1"
RETRY_STATES = frozenset({"55P03", "40001", "40P01"})

STATE_PROBLEMS: Mapping[str, ProblemType] = {
    "CS400": BAD_INPUT,
    "CS403": FORBIDDEN,
    "CS404": NOT_FOUND,
    "CS409": problem_type_for_status(409),
    "CS410": problem_type_for_status(410),
    "42501": FORBIDDEN,
    "55P03": UNAVAILABLE,
    "40001": UNAVAILABLE,
    "40P01": UNAVAILABLE,
}

MESSAGE_PROBLEMS: Mapping[tuple[str, str], ProblemType] = {
    ("CS409", "last-workspace-admin"): ProblemType(
        "/problems/last-workspace-admin", "The workspace needs an admin", 409
    ),
    ("CS404", "invitation-invalid"): ProblemType(
        "/problems/invitation-invalid", "This invitation link isn't valid", 404
    ),
    ("CS409", "invitation-used"): ProblemType(
        "/problems/invitation-used", "This invitation was already used", 409
    ),
    ("CS410", "invitation-expired"): ProblemType(
        "/problems/invitation-expired", "This invitation has expired", 410
    ),
    ("CS409", "support-grant-exists"): ProblemType(
        "/problems/support-grant-exists", "Already has access", 409
    ),
    ("CS409", "support-grant-ended"): ProblemType(
        "/problems/support-grant-ended", "Access has already ended", 409
    ),
    ("CS409", "organisation-admin-deactivation"): ProblemType(
        "/problems/organisation-admin", "An organisation admin", 409
    ),
}

MESSAGE_DETAILS: Mapping[str, str] = {
    "last-workspace-admin": "Every workspace keeps a workspace admin. Make someone else its admin first.",
    "organisation-admin-deactivation": "The CellScribe team manages organisation admins.",
}


def database_cause(error: BaseException) -> psycopg.Error | None:
    original = error.orig if isinstance(error, DBAPIError) else error
    return original if isinstance(original, psycopg.Error) else None


def problem_for_database_error(error: BaseException) -> ProblemError:
    cause = database_cause(error)
    state = cause.sqlstate if cause is not None else None
    message = (cause.diag.message_primary or "") if cause is not None else ""
    kind = STATE_PROBLEMS.get(state or "")
    if cause is None or state is None or kind is None:
        logger.error("database error without a mapping: sqlstate %s", state)
        return ProblemError(INTERNAL)
    logger.info("database refusal: sqlstate %s, %s", state, message)
    kind = MESSAGE_PROBLEMS.get((state, message), kind)
    headers = {"Retry-After": RETRY_AFTER_SECONDS} if state in RETRY_STATES else None
    return ProblemError(kind, MESSAGE_DETAILS.get(message), headers=headers)


# Maps the SQLSTATE codes of the definer functions and PostgreSQL's refusals to problem types; others are 500.
