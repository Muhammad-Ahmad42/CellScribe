from collections.abc import Mapping

TYPES: Mapping[str, tuple[str, str, str, str, str]] = {
    "note": ("A note", "notes", "Issue", "Review the note", "issues/{issueId}"),
    "reply": ("A reply", "held replies", "Email", "Review the reply", "email-agent/replies/{replyId}"),
    "complaint_reply": (
        "A complaint reply",
        "complaint replies",
        "Complaint",
        "Review the reply",
        "email-agent/replies/{replyId}",
    ),
    "report": ("A report", "held reports", "Report", "Review the report", "reports/{reportId}"),
    "recipient_list_change": (
        "A recipient list change",
        "recipient list changes",
        "List",
        "Review the change",
        "settings/recipient-lists?change={changeId}",
    ),
    "external_reply": (
        "An external reply",
        "external replies",
        "Email",
        "Review the reply",
        "email-agent/replies/{replyId}",
    ),
    "compliance_pack": (
        "A compliance pack",
        "compliance packs",
        "Pack",
        "Review the pack",
        "compliance-packs?pack={packId}",
    ),
    "ticket": ("A P1 ticket", "P1 tickets", "Ticket", "Review the ticket", "email-agent/emails/{emailId}"),
    "change_draft": (
        "A change draft",
        "change drafts",
        "Change",
        "Review the change draft",
        "change-proposals/{proposalId}",
    ),
}
PARAGRAPHS: Mapping[str, str] = {
    "note": "CellScribe wrote a note and checked every figure in it against the source rows. "
    "Approved notes go into tomorrow's report and the cell's history.",
    "reply": "CellScribe drafted a reply and checked every figure in it. "
    "Nothing is sent until it is approved.",
    "complaint_reply": "CellScribe drafted a reply to a customer complaint. Customer details are masked, "
    "and nothing is sent until it is approved.",
    "report": "Nothing goes to the recipients until it is approved.",
    "recipient_list_change": "The list keeps sending to its current members until another workspace admin "
    "approves.",
}
GENERIC = "Nothing happens until it is approved."
DECIDE = "Approve or reject it in CellScribe. If someone else decides first, the link shows their decision."
DIGEST = (
    "Approve or reject each one in CellScribe. If someone else decides first, its link shows their decision."
)
MAX_DIGEST = 20
REASONS: Mapping[str, str] = {
    "named": "you're named to approve {types} in {workspace}",
    "role_default": "your role approves {types} in {workspace}",
    "workspace_admin": "you're a workspace admin in {workspace}",
}


def words_for(subject_type: str) -> tuple[str, str, str, str, str]:
    return TYPES.get(subject_type, ("An item", "items", "Item", "Open approvals", "approvals"))


# M8's words: each item type's article and plural, fact label, button, route, and the why lines (proposed).
