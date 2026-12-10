"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";

import {
  type ListDecide,
  useRecipientListReject,
} from "../hooks/use-recipient-list-reject";
import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListChange } from "../schemas/recipient-list-admin-schema";

type RecipientListRejectProps = {
  change: ListChange;
  words: RecipientListWords;
  reject: RejectWords;
  decide: ListDecide;
  onClose: (decided: boolean) => void;
};

export function RecipientListReject({
  change,
  words,
  reject,
  decide,
  onClose,
}: RecipientListRejectProps) {
  const flow = useRecipientListReject(change, decide, words.toasts, onClose);
  const reasons = useApprovalReasons("recipient_list_change");
  const subject = rejectText(reject, {
    type: "recipient_list_change",
    context: "page",
    label: change.list_name,
  });
  return (
    <RejectDialog
      open
      subject={subject}
      reasons={reasons.reasons}
      reasonsFailed={reasons.failed}
      status={flow.status}
      draft={flow.draft.draft}
      onDraftChange={flow.draft.keep}
      onSubmit={(values) => void flow.submit(values)}
      onClose={() => onClose(false)}
    />
  );
}
// O7 over J11's drawer (J11 §9): "Reject the change to {list}" with the list change's reasons, its draft kept until a rejection.
