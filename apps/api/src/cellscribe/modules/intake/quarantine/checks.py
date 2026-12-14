from typing import cast, get_args

from cellscribe.modules.intake.auth_results import MethodResult, parse
from cellscribe.modules.intake.gate.sender import authentication_passes, dmarc_verdict, domain_of
from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.schemas import (
    AuthenticationCheck,
    AuthResult,
    AuthResults,
    CheckResult,
    QuarantineCheck,
    QuarantineChecks,
)
from cellscribe.modules.intake.rules.allowlist_schemas import EXACT_ADDRESS, UNSAFE_POINTS

METHODS = frozenset({"spf", "dkim", "dmarc"})
KNOWN = frozenset(get_args(AuthResult))
FILE_REASONS = frozenset({"type_not_allowed", "too_large", "infected", "archive_limits", "unknown_type"})
LIMIT_REASONS = frozenset({"sender_limit", "workspace_limit"})
LONGEST_ADDRESS = 254
BAD_VERDICTS = frozenset({"type_not_allowed", "too_large", "infected", "archive_limits"})


def _shown(method: str, results: list[MethodResult], from_domain: str | None) -> AuthResult:
    if method == "dmarc":
        verdict = dmarc_verdict(results, from_domain)
        if verdict is not None:
            return cast(AuthResult, verdict if verdict in KNOWN else "none")
    values = [item.verdict for item in results if item.method == method and item.verdict in KNOWN]
    if not values:
        return "none"
    return cast(AuthResult, "pass" if "pass" in values else values[0])


def parse_auth(raw: str | None, from_domain: str | None = None) -> AuthResults | None:
    results = parse(raw) if raw else None
    if not results or not any(item.method in METHODS for item in results):
        return None
    return AuthResults(
        spf=_shown("spf", results, from_domain),
        dkim=_shown("dkim", results, from_domain),
        dmarc=_shown("dmarc", results, from_domain),
    )


def results_pass(results: AuthResults | None) -> bool:
    if results is None:
        return False
    if results.dmarc == "pass":
        return True
    return results.dmarc == "none" and "pass" in (results.spf, results.dkim)


def _allowlist(row: HoldRow) -> CheckResult:
    if "sender_not_allowed" in row.reason_codes:
        return "failed"
    return "passed" if row.gate is not None else "not_checked"


def _authentication(row: HoldRow) -> AuthenticationCheck:
    results = parse_auth(row.auth_results, domain_of(row.from_addr) or None)
    if "authentication_failed" in row.reason_codes:
        return AuthenticationCheck(result="failed", results=results)
    if results is None or row.gate is None:
        return AuthenticationCheck(result="not_checked", results=results)
    passed = authentication_passes(row.auth_results or "", row.from_addr)
    return AuthenticationCheck(result="passed" if passed else "failed", results=results)


def _attachments(row: HoldRow, files: list[AttachmentRow]) -> CheckResult:
    if FILE_REASONS & set(row.reason_codes) or any(item.verdict in BAD_VERDICTS for item in files):
        return "failed"
    unchecked = any(item.verdict in (None, "not_checked") for item in files)
    return "not_checked" if unchecked or row.gate is None else "passed"


def _rate_limit(row: HoldRow) -> CheckResult:
    if LIMIT_REASONS & set(row.reason_codes):
        return "failed"
    return "passed" if row.gate is not None else "not_checked"


def build_checks(row: HoldRow, files: list[AttachmentRow]) -> QuarantineChecks:
    return QuarantineChecks(
        allowlist=QuarantineCheck(result=_allowlist(row)),
        authentication=_authentication(row),
        attachments=QuarantineCheck(result=_attachments(row, files)),
        rate_limit=QuarantineCheck(result=_rate_limit(row)),
    )


def is_infected(row: HoldRow, files: list[AttachmentRow]) -> bool:
    return "infected" in row.reason_codes or any(
        item.verdict == "infected" or item.scan == "infected" for item in files
    )


def usable_address(address: str) -> bool:
    if not address or len(address) > LONGEST_ADDRESS or address.startswith("@"):
        return False
    if any(ord(character) in UNSAFE_POINTS for character in address):
        return False
    return EXACT_ADDRESS.fullmatch(address) is not None


def sender_authenticated(row: HoldRow) -> bool:
    return usable_address(row.from_addr) and _authentication(row).result == "passed"


# The gate's checks read back from a hold: the four verdicts, the authentication results, infection, trust.
