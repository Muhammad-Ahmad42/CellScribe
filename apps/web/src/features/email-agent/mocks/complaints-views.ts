import type { Capability } from "@/config/capabilities";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import type { MockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type { Complaint } from "../schemas/complaint-schema";

type Withheld = Complaint["withheld_actions"][number];
type Action = Complaint["allowed_actions"][number];

const OPEN: ReadonlySet<Complaint["state"]> = new Set([
  "needs_reply",
  "returned",
]);
const SENT: ReadonlySet<Complaint["state"]> = new Set([
  "waiting_for_approval",
  "sent",
]);
const ACTIONS: readonly Action[] = ["reply", "send_for_approval"];

function withheld(action: Action, code: Withheld["code"], reason: string) {
  return { action, code, reason, required_roles: [] } satisfies Withheld;
}

function missing(action: Action): Withheld {
  const capability: Capability = "complaints.reply";
  const roles = CAPABILITY_GRANTS[capability].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `Needs the ${roles.join(" or ")} role.`;
  return { action, code: "missing_capability", reason, required_roles: roles };
}

function actionsFor(complaint: Complaint, member: MockMember) {
  const mine = complaint.assignee?.id === member.userId;
  const replies = member.can("complaints.reply");
  const held = (complaint.draft?.number_check.mismatches.length ?? 0) > 0;
  if (!replies) return { allowed: [], held: ACTIONS.map(missing) };
  if (SENT.has(complaint.state)) {
    const reason = "Already sent for approval.";
    return {
      allowed: [],
      held: ACTIONS.map((a) => withheld(a, "already_sent", reason)),
    };
  }
  if (!OPEN.has(complaint.state) || !complaint.draft || !mine) {
    return { allowed: [], held: [] };
  }
  const reason = "A figure doesn't match its source. Edit it before you send.";
  return held
    ? {
        allowed: ["reply" as const],
        held: [withheld("send_for_approval", "figure_held", reason)],
      }
    : { allowed: [...ACTIONS], held: [] };
}

export function viewFor(complaint: Complaint, member: MockMember): Complaint {
  const { allowed, held } = actionsFor(complaint, member);
  const figures = member.can("kpis.read");
  const decides = member.can("approvals.decide.complaint_reply");
  const { approval } = complaint;
  return {
    ...complaint,
    allowed_actions: allowed,
    withheld_actions: held,
    cells: complaint.cells.map(({ figures: shown, ...cell }) =>
      figures ? { ...cell, figures: shown } : cell,
    ),
    approval: approval && {
      ...approval,
      allowed_actions:
        decides && approval.status === "pending" ? ["approve", "reject"] : [],
    },
  };
}

export const assignedOnly = (member: MockMember) =>
  member.can("complaints.reply");
// Mock only: a complaint as the API answers it to this person: their actions and reasons, figures for KPI readers, the approval's own.
