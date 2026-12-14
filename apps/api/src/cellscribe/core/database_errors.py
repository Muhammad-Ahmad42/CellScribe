import logging
from collections.abc import Mapping

import psycopg
from sqlalchemy.exc import DBAPIError

from cellscribe.core.problems import (
    BAD_INPUT,
    EMAIL_MISMATCH,
    EMAIL_NOT_VERIFIED,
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
RETRY_STATES = frozenset({"55P03", "40001", "40P01", "25P03", "25P04", "57014"})
LOST_CONNECTION_STATES = frozenset({"57P01", "57P02", "57P03"})
LOST_CONNECTION_CLASS = "08"
LOST_CONNECTION = "lost-connection"

STATE_PROBLEMS: Mapping[str, ProblemType] = {
    "CS400": BAD_INPUT,
    "CS403": FORBIDDEN,
    "CS404": NOT_FOUND,
    "CS409": problem_type_for_status(409),
    "CS410": problem_type_for_status(410),
    "42501": FORBIDDEN,
    **dict.fromkeys(RETRY_STATES, UNAVAILABLE),
    LOST_CONNECTION: UNAVAILABLE,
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
    ("CS409", "person-deactivated"): ProblemType("/problems/person-deactivated", "Deactivated", 409),
    ("CS409", "membership-ended"): ProblemType("/problems/membership-ended", "Access has ended", 409),
    ("CS400", "support-grant-window"): ProblemType(
        "/problems/support-grant-shorter", "That would shorten the access", 422
    ),
    ("CS400", "organisation-invalid"): ProblemType("/problems/validation", "The request is not valid", 422),
    ("CS403", "invitation-address-wrong"): EMAIL_MISMATCH,
    ("CS403", "invitation-unverified"): EMAIL_NOT_VERIFIED,
}

MESSAGE_DETAILS: Mapping[str, str] = {
    "last-workspace-admin": "Every workspace keeps a workspace admin. Make someone else its admin first.",
    "organisation-admin-deactivation": "The CellScribe team manages organisation admins.",
}


def database_cause(error: BaseException) -> psycopg.Error | None:
    original = error.orig if isinstance(error, DBAPIError) else error
    return original if isinstance(original, psycopg.Error) else None


def is_lost_connection(cause: psycopg.Error) -> bool:
    if not isinstance(cause, psycopg.OperationalError):
        return False
    state = cause.sqlstate
    return state is None or state.startswith(LOST_CONNECTION_CLASS) or state in LOST_CONNECTION_STATES


def mapped_state(cause: psycopg.Error | None) -> str | None:
    if cause is None:
        return None
    if is_lost_connection(cause):
        return LOST_CONNECTION
    return cause.sqlstate


def problem_for_database_error(error: BaseException) -> ProblemError:
    cause = database_cause(error)
    state = mapped_state(cause)
    message = (cause.diag.message_primary or "") if cause is not None else ""
    kind = STATE_PROBLEMS.get(state or "")
    if cause is None or state is None or kind is None:
        logger.error("database error without a mapping: sqlstate %s", state)
        return ProblemError(INTERNAL)
    logger.info("database refusal: sqlstate %s, %r", state, message)
    kind = MESSAGE_PROBLEMS.get((state, message), kind)
    retry = state in RETRY_STATES or state == LOST_CONNECTION
    headers = {"Retry-After": RETRY_AFTER_SECONDS} if retry else None
    return ProblemError(kind, MESSAGE_DETAILS.get(message), headers=headers)


# Maps the SQLSTATE codes of the definer functions and PostgreSQL's refusals to problem types; others are 500.
