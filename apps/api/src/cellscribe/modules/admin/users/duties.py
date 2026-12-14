from uuid import UUID

from cellscribe.modules.admin.users.repository import UserRow
from cellscribe.modules.admin.users.schemas import ApproverDuty

ITEM_TEXT = {
    "note": "notes",
    "reply": "replies",
    "complaint_reply": "complaint replies",
    "external_reply": "external replies",
    "report": "reports",
    "compliance_pack": "compliance packs",
    "ticket": "tickets",
    "change_draft": "change drafts",
    "recipient_list_change": "recipient list changes",
}


def item_text(codes: object) -> list[str]:
    found = codes if isinstance(codes, list) else []
    return [ITEM_TEXT.get(str(code), str(code)) for code in found]


def duties_of(row: UserRow) -> list[ApproverDuty]:
    return [
        ApproverDuty(
            workspace_id=UUID(str(duty["workspace_id"])),
            workspace_name=str(duty["workspace_name"]),
            item_types=item_text(duty["item_types"]),
        )
        for duty in row.duties
    ]


# Turns the approver duties of one person into the contract's lines with item types as display text.
