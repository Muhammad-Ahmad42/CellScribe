export {
  APPROVAL_REASONS_KEY,
  createApprovalReasonsStore,
} from "@/lib/approvals/approval-reasons-store";
export {
  type RejectDraft,
  useRejectDraft,
} from "@/lib/approvals/reject-drafts";
export {
  EMPTY_REJECT,
  type RejectProblem,
  rejectFormSchema,
  type RejectValues,
} from "@/lib/approvals/reject-form";
export {
  IDLE_REJECT,
  type RejectClose,
  type RejectOutcome,
  rejectOutcome,
  type RejectStatus,
} from "@/lib/approvals/reject-outcome";
export {
  type ApprovalReason,
  type ApprovalReasonCode,
  type ApprovalReasons,
  type ApprovalSubjectType,
  isRejectSubject,
  NOTE_LIMIT,
  reasonsFor,
  type RejectContext,
  REJECT_SUBJECTS,
  type RejectSubjectType,
  shortLabelOf,
} from "@/lib/approvals/reject-reasons";
export { fillTemplate as fillWords } from "@/lib/format";
export {
  type RejectSubject,
  type RejectText,
  rejectText,
  type RejectWords,
  rejectWordsSchema,
} from "@/lib/approvals/reject-words";
export {
  type ReasonsView,
  useApprovalReasons,
} from "@/lib/approvals/use-approval-reasons";
export { type FileSize, fileSize } from "@/lib/approvals/file-size";
export type {
  OutgoingMessage,
  OutgoingRecipient,
} from "@/lib/approvals/schemas/outgoing-schema";
export {
  type SendSubjectType,
  type SendText,
  sendText,
  type SendWords,
  sendWordsSchema,
} from "@/lib/approvals/send-words";
export {
  type ConfirmSend,
  type SendClose,
  type SendDecide,
  sendClosesOnFailure,
  useConfirmSend,
} from "@/lib/approvals/use-confirm-send";
export { type OutgoingView, useOutgoing } from "@/lib/approvals/use-outgoing";
// The public entry of lib/approvals (O6, O7): reasons, the outgoing message, the words, the form rules, the outcomes and the drafts.
