from collections.abc import Collection
from datetime import datetime, timedelta

from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.problems import MFA_REQUIRED, ProblemError, ProblemExtras

SECOND_FACTOR_METHODS = frozenset({"mfa", "otp", "hwk", "swk", "sms"})
SUPPORT_MINUTES = 5


def has_second_factor(claims: IdentityClaims, mfa_acr_values: Collection[str]) -> bool:
    if claims.acr is not None and claims.acr in mfa_acr_values:
        return True
    return any(method in SECOND_FACTOR_METHODS for method in claims.amr)


def is_fresh(claims: IdentityClaims, minutes: int, now: datetime) -> bool:
    if claims.auth_time is None:
        return False
    age = now - claims.auth_time
    return timedelta(0) - timedelta(minutes=1) <= age <= timedelta(minutes=minutes)


def fresh_check_detail(minutes: int) -> str:
    subject = "Support access" if minutes == SUPPORT_MINUTES else "This change"
    return f"{subject} needs a two-step check from the last {minutes} minutes. Verify again to go on."


def require_fresh_check(
    claims: IdentityClaims, minutes: int, mfa_acr_values: Collection[str], now: datetime
) -> None:
    if has_second_factor(claims, mfa_acr_values) and is_fresh(claims, minutes, now):
        return
    raise ProblemError(
        MFA_REQUIRED, fresh_check_detail(minutes), extras=ProblemExtras(max_age_minutes=minutes)
    )


# The fresh two-step check: a second factor in acr or amr, and an auth_time within the action's window.
