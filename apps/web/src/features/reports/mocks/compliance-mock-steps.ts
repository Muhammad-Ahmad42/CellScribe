import { PACK_APPROVAL_ID } from "@/lib/approvals/mocks/outgoing.fixtures";
import type { MockMember } from "@/lib/session/mocks/mock-member";

import type {
  CompliancePack,
  CoverNote,
  PackApproval,
  PackDecision,
} from "../schemas/compliance-pack-schema";
import { PACK_IDS } from "./compliance-packs.fixtures";

const REASON_LABELS: Readonly<Record<string, string>> = {
  figure_wrong: "figure is wrong",
  wrong_recipients: "wrong recipients",
  needs_rewording: "needs rewording",
  files_missing: "files missing",
};

const WAITING_EDIT = {
  action: "edit",
  code: "waiting_for_approval" as const,
  reason: "The pack is waiting for approval. Editing needs a new approval.",
  required_roles: [],
};

export function noteSaved(
  note: CoverNote,
  text: string,
  name: string,
  userId: string,
): CoverNote {
  return {
    ...note,
    body: [{ text: text.trim() }],
    written_by: { kind: "person", name, user_id: userId },
    number_check: { ...note.number_check, mismatches: [] },
    version: note.version + 1,
  };
}

export function approvalFor(pack: CompliancePack, at: string): PackApproval {
  const id =
    pack.id === PACK_IDS.week46
      ? PACK_APPROVAL_ID
      : `${pack.id.slice(0, -2)}b2`;
  return {
    id,
    status: "pending",
    decision: null,
    requested_at: at,
    waiting_for_you: true,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    allowed_actions: ["approve", "reject"],
  };
}

export function waitingNote(note: CoverNote | null): CoverNote | null {
  return (
    note && { ...note, allowed_actions: [], withheld_actions: [WAITING_EDIT] }
  );
}

export function decidedPack(
  pack: CompliancePack,
  body: PackDecision,
  member: MockMember,
  at: string,
): Partial<CompliancePack> {
  const approved = body.decision === "approved";
  const approval = pack.approval && {
    ...pack.approval,
    status: "decided" as const,
    decision: body.decision,
    waiting_for_you: false,
    decided_by: { id: member.userId, name: member.userName },
    decided_at: at,
    reason_label: approved
      ? null
      : (REASON_LABELS[body.reason_code ?? ""] ?? "other"),
    allowed_actions: [],
  };
  const note = pack.cover_note && {
    ...pack.cover_note,
    allowed_actions: approved ? [] : ["edit" as const],
    withheld_actions: [],
  };
  return {
    state: approved ? "sent" : "rejected",
    sent_at: approved ? at : null,
    approval,
    cover_note: note,
    allowed_actions: approved ? [] : ["submit"],
  };
}
// Mock only: the steps of G3's writes: a saved cover note, a new approval (E7's ID for week 46, so O6 finds its message) and a decision.
