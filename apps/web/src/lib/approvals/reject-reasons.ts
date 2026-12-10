import type { components } from "@cellscribe/contracts";

export type ApprovalSubjectType = components["schemas"]["ApprovalSubjectType"];
export type ApprovalReasonCode = components["schemas"]["ApprovalReasonCode"];
export type ApprovalReasons = components["schemas"]["ApprovalReasons"];
export type ApprovalReason = ApprovalReasons["data"][number]["reasons"][number];

export const REJECT_SUBJECTS = [
  "note",
  "reply",
  "external_reply",
  "complaint_reply",
  "report",
  "recipient_list_change",
  "change_draft",
] as const satisfies readonly ApprovalSubjectType[];

export type RejectSubjectType = (typeof REJECT_SUBJECTS)[number];

export type RejectContext = "page" | "queue";

export const NOTE_LIMIT = 500;

export function isRejectSubject(
  type: ApprovalSubjectType,
): type is RejectSubjectType {
  return (REJECT_SUBJECTS as readonly string[]).includes(type);
}

export function reasonsFor(
  catalogue: ApprovalReasons | null,
  type: ApprovalSubjectType,
): ApprovalReason[] | null {
  if (!catalogue) return null;
  const entry = catalogue.data.find((item) => item.subject_type === type);
  return entry ? entry.reasons : [];
}

export function shortLabelOf(
  catalogue: ApprovalReasons | null,
  type: ApprovalSubjectType,
  code: ApprovalReasonCode,
): string | null {
  const reasons = reasonsFor(catalogue, type) ?? [];
  return reasons.find((reason) => reason.code === code)?.short ?? null;
}
// O7's subjects and reasons (O7 §6.2; O7-Q5 (a)): the catalogue's entry for a subject type in its order, its short label, the note's limit.
