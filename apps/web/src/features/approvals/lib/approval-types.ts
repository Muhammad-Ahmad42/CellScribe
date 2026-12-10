import {
  activityGlyph,
  arrowLeftRightGlyph,
  fileTextGlyph,
  type Glyph,
  mailGlyph,
  messageSquareGlyph,
  octagonAlertGlyph,
  sendAltGlyph,
  shieldCheckGlyph,
  usersGlyph,
} from "@/components/ui/icons";
import type { Capability } from "@/config/capabilities";
import type { FlagName } from "@/config/flags";

import type { ApprovalSubjectType } from "../schemas/approval-schema";

export interface ApprovalTypeInfo {
  icon: Glyph;
  flag: FlagName | null;
  view: Capability;
  decide: Capability;
  sends: boolean;
}

const info = (
  icon: Glyph,
  view: Capability,
  decide: Capability,
  extra: Partial<Pick<ApprovalTypeInfo, "flag" | "sends">> = {},
): ApprovalTypeInfo => ({
  icon,
  view,
  decide,
  flag: extra.flag ?? null,
  sends: extra.sends ?? false,
});

export const APPROVAL_TYPES: Readonly<
  Record<ApprovalSubjectType, ApprovalTypeInfo>
> = {
  note: info(activityGlyph, "issues.read", "notes.approve"),
  reply: info(mailGlyph, "replies.read", "approvals.decide.reply", {
    sends: true,
  }),
  complaint_reply: info(
    messageSquareGlyph,
    "replies.read",
    "approvals.decide.complaint_reply",
    { sends: true },
  ),
  external_reply: info(
    sendAltGlyph,
    "replies.read",
    "approvals.decide.external_reply",
    { flag: "external_sends", sends: true },
  ),
  report: info(fileTextGlyph, "reports.read", "approvals.decide.report"),
  compliance_pack: info(
    shieldCheckGlyph,
    "compliance_packs.read",
    "approvals.decide.compliance_pack",
    { flag: "compliance_packs" },
  ),
  ticket: info(
    octagonAlertGlyph,
    "agent_runs.read",
    "approvals.decide.ticket",
    {
      flag: "p1_tickets",
    },
  ),
  change_draft: info(
    arrowLeftRightGlyph,
    "change_proposals.read",
    "approvals.decide.change_draft",
    { flag: "change_proposals" },
  ),
  recipient_list_change: info(
    usersGlyph,
    "recipient_lists.read",
    "approvals.decide.recipient_list_change",
  ),
};

export const CHIP_TYPES: readonly ApprovalSubjectType[] = [
  "note",
  "reply",
  "complaint_reply",
  "external_reply",
  "compliance_pack",
];

export const DECIDE_CAPABILITIES: readonly Capability[] = Object.values(
  APPROVAL_TYPES,
).map((each) => each.decide);

export function typeShown(
  type: ApprovalSubjectType,
  flagOn: (flag: FlagName) => boolean,
): boolean {
  const flag = APPROVAL_TYPES[type].flag;
  return flag === null || flagOn(flag);
}
// E7 §4.2 as data: each item type's icon, release flag, the page's view capability, its decide capability and whether approving sends it.
