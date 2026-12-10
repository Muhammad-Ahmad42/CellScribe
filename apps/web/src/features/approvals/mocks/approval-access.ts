import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import type { MockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import { APPROVAL_TYPES, typeShown } from "../lib/approval-types";
import type { Approval } from "../schemas/approval-schema";

export const sendsOnApproval = (item: Approval) =>
  APPROVAL_TYPES[item.subject_type].sends;

export const shownTo = (member: MockMember) => (item: Approval) =>
  typeShown(item.subject_type, member.flagOn);

export const decidableBy = (member: MockMember) => (item: Approval) =>
  member.can(APPROVAL_TYPES[item.subject_type].decide);

export function refused(item: Approval): Approval {
  const { decide } = APPROVAL_TYPES[item.subject_type];
  const roles = CAPABILITY_GRANTS[decide].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    ...item,
    allowed_actions: [],
    withheld_actions: (["approve", "reject"] as const).map((action) => ({
      action,
      code: "missing_capability",
      reason: `Needs the ${roles.join(" or ")} role.`,
      required_roles: roles,
    })),
  };
}
// Mock only: which items the role preset sees and may decide, and an item whose decision the API refused, with the roles that may.
