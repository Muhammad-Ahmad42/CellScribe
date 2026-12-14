from collections.abc import Mapping
from dataclasses import dataclass

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName


@dataclass(frozen=True)
class Reason:
    code: str
    chip: str
    short: str


@dataclass(frozen=True)
class TypeRule:
    capability: Capability
    flag: FlagName | None
    label: str
    default_label: str
    editable: bool


FIGURE = Reason("figure_wrong", "A figure is wrong", "a figure is wrong")
OTHER = Reason("other", "Other", "other")
REASONS: Mapping[str, tuple[Reason, ...]] = {
    "note": (
        FIGURE,
        Reason("cause_wrong", "The cause is wrong", "cause is wrong"),
        Reason("not_enough_evidence", "Not enough evidence", "not enough evidence"),
        Reason("not_a_real_issue", "Not a real issue", "not a real issue"),
        OTHER,
    ),
    "reply": (
        FIGURE,
        Reason("needs_person", "Needs a person to answer", "needs a person to answer"),
        Reason("wrong_recipients", "Wrong recipients", "wrong recipients"),
        OTHER,
    ),
    "complaint_reply": (
        FIGURE,
        Reason("verdict_wrong", "The verdict is wrong", "verdict is wrong"),
        Reason("needs_rewording", "Needs rewording", "needs rewording"),
        OTHER,
    ),
    "report": (
        FIGURE,
        Reason("files_missing", "Files are missing", "files are missing"),
        Reason("wrong_recipients", "Wrong recipients", "wrong recipients"),
        OTHER,
    ),
    "recipient_list_change": (
        Reason("address_wrong", "An address is wrong", "an address is wrong"),
        Reason("should_not_get_it", "Someone shouldn't get it", "someone shouldn't get it"),
        Reason("someone_missing", "Someone is missing", "someone is missing"),
        OTHER,
    ),
    "external_reply": (FIGURE, OTHER),
    "compliance_pack": (FIGURE, OTHER),
    "ticket": (FIGURE, OTHER),
    "change_draft": (
        FIGURE,
        Reason("not_enough_evidence", "Not enough evidence", "not enough evidence"),
        OTHER,
    ),
}
C = Capability
RULES: Mapping[str, TypeRule] = {
    "note": TypeRule(
        C.NOTES_APPROVE, None, "Notes", "With nobody named, reviewers and managers approve.", True
    ),
    "reply": TypeRule(
        C.APPROVALS_DECIDE_REPLY,
        None,
        "Held replies",
        "With nobody named, reviewers and managers approve.",
        True,
    ),
    "complaint_reply": TypeRule(
        C.APPROVALS_DECIDE_COMPLAINT_REPLY,
        None,
        "Complaint replies",
        "With nobody named, managers approve.",
        True,
    ),
    "report": TypeRule(
        C.APPROVALS_DECIDE_REPORT,
        None,
        "Held reports",
        "With nobody named, reviewers and managers approve.",
        True,
    ),
    "recipient_list_change": TypeRule(
        C.APPROVALS_DECIDE_RECIPIENT_LIST_CHANGE,
        None,
        "Recipient list changes",
        "Workspace admins approve, never the person who asked.",
        False,
    ),
    "external_reply": TypeRule(
        C.APPROVALS_DECIDE_EXTERNAL_REPLY,
        FlagName.EXTERNAL_SENDS,
        "External replies",
        "Managers approve.",
        True,
    ),
    "compliance_pack": TypeRule(
        C.APPROVALS_DECIDE_COMPLIANCE_PACK,
        FlagName.COMPLIANCE_PACKS,
        "Compliance packs",
        "Managers approve.",
        True,
    ),
    "ticket": TypeRule(C.APPROVALS_DECIDE_TICKET, FlagName.P1_TICKETS, "Tickets", "Reviewers approve.", True),
    "change_draft": TypeRule(
        C.APPROVALS_DECIDE_CHANGE_DRAFT,
        FlagName.CHANGE_PROPOSALS,
        "Change drafts",
        "Reviewers approve.",
        True,
    ),
}
HOURS = {"complaint_reply": (4, 72), "recipient_list_change": (24, 168)}
DEFAULT_HOURS = (2, 24)
WHY = {
    "note": "Notes on critical issues wait for a reviewer or manager",
    "reply": "Held replies wait for a reviewer or manager",
    "complaint_reply": "Complaint replies wait for a care agent or manager",
    "report": "Held reports wait for a reviewer or manager",
    "recipient_list_change": "Recipient list changes wait for a workspace admin",
}


def reason_codes(subject_type: str) -> frozenset[str]:
    return frozenset(each.code for each in REASONS.get(subject_type, ()))


# What each approval type needs: capability, flag, reject reasons, words and reminder timings (P100, P110).
