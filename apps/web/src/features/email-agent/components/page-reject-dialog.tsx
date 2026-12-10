"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";

import { type RejectSource, usePageReject } from "../hooks/use-page-reject";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type PageRejectDialogProps = {
  reply: Reply;
  words: ReplyWords;
  reject: RejectWords;
  source: RejectSource;
  onClose: (decided: boolean) => void;
};

const inSentence = (thread: string) =>
  `${thread.charAt(0).toLocaleLowerCase()}${thread.slice(1)}`;

export function PageRejectDialog({
  reply,
  words,
  reject,
  source,
  onClose,
}: PageRejectDialogProps) {
  const flow = usePageReject(source, words.toasts, onClose);
  const reasons = useApprovalReasons(reply.kind);
  const thread = inSentence(reply.thread_label);
  const subject = rejectText(reject, {
    type: reply.kind,
    context: "page",
    label: fillTemplate(words.actions.rejectLabel, { thread }),
    careAgent: reply.care_agent,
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
// O7 over F5 (F5 §9): the reply's own reasons and words, "the regulator desk" in its line, the draft kept until a rejection.
