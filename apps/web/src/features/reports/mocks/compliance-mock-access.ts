import type { MockMember } from "@/lib/session/mocks/mock-member";

import type {
  CompliancePack,
  CoverNote,
} from "../schemas/compliance-pack-schema";

type Withheld = CompliancePack["withheld_actions"][number];

const EDIT_ROLES = ["Engineer", "Manager"];
const DECIDE_ROLES = ["Manager"];

const missing = (
  action: string,
  roles: string[],
  reason: string,
): Withheld => ({
  action,
  code: "missing_capability",
  reason,
  required_roles: roles,
});

function noteAsSeen(note: CoverNote, member: MockMember): CoverNote {
  if (member.can("compliance_packs.edit")) return note;
  const reason = "Editing the cover note needs the Engineer or Manager role.";
  return {
    ...note,
    allowed_actions: [],
    withheld_actions: [missing("edit", EDIT_ROLES, reason)],
  };
}

function decisionsAsSeen(pack: CompliancePack, member: MockMember) {
  if (member.can("approvals.decide.compliance_pack")) return pack;
  const offered: string[] = pack.allowed_actions.filter(
    (action) => action === "approve" || action === "reject",
  );
  const reason = "Deciding on a compliance pack needs the Manager role.";
  return {
    ...pack,
    allowed_actions: pack.allowed_actions.filter(
      (action) => !offered.includes(action),
    ),
    withheld_actions: [
      ...pack.withheld_actions,
      ...offered.map((action) => missing(action, DECIDE_ROLES, reason)),
    ],
  };
}

function submitAsSeen(pack: CompliancePack, member: MockMember) {
  if (
    member.can("compliance_packs.edit") ||
    !pack.allowed_actions.includes("submit")
  )
    return pack;
  const reason =
    "Sending a pack for approval needs the Engineer or Manager role.";
  return {
    ...pack,
    allowed_actions: pack.allowed_actions.filter(
      (action) => action !== "submit",
    ),
    withheld_actions: [
      ...pack.withheld_actions,
      missing("submit", EDIT_ROLES, reason),
    ],
  };
}

export function packAsSeen(
  pack: CompliancePack,
  member: MockMember,
): CompliancePack {
  const shaped = submitAsSeen(decisionsAsSeen(pack, member), member);
  const note = shaped.cover_note && noteAsSeen(shaped.cover_note, member);
  const waiting = shaped.approval?.status === "pending";
  const approval = shaped.approval && {
    ...shaped.approval,
    waiting_for_you: waiting && member.can("approvals.decide.compliance_pack"),
  };
  return structuredClone({ ...shaped, cover_note: note, approval });
}
// Mock only: a pack as the API answers one person, its edit, send and decisions withheld with the roles that hold them.
