"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  isRejectSubject,
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";

import { useQueueReject } from "../hooks/use-queue-reject";
import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalSubjectType } from "../schemas/approval-schema";
import type { Rejecting } from "./queue-reject";

type QueueRejectDialogProps = {
  words: ApprovalWords;
  reject: RejectWords;
  type: ApprovalSubjectType | null;
  rejecting: Rejecting;
  onDone: () => void;
};

export function QueueRejectDialog(props: QueueRejectDialogProps) {
  const { words, reject, type, rejecting, onDone } = props;
  const { item, trigger } = rejecting;
  const close = (focusTrigger: boolean) => {
    onDone();
    if (focusTrigger) requestAnimationFrame(() => trigger.focus());
  };
  const flow = useQueueReject(words, item, type, close);
  const reasons = useApprovalReasons(item.subject_type);
  const subjectType = isRejectSubject(item.subject_type)
    ? item.subject_type
    : "note";
  return (
    <RejectDialog
      open
      subject={rejectText(reject, {
        type: subjectType,
        context: "queue",
        label: item.label,
      })}
      reasons={reasons.reasons}
      reasonsFailed={reasons.failed}
      status={flow.status}
      draft={flow.draft.draft}
      onDraftChange={flow.draft.keep}
      onSubmit={(values) => void flow.submit(values)}
      onClose={() => close(true)}
    />
  );
}
// O7 opened from an E7 card (O7 §3): the queue's words for the item, its reasons and draft, and the rejection through E7's list.
