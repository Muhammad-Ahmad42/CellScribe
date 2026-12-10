"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";
import { fillTemplate, inSentence } from "@/lib/format";

import { type RejectSource, usePageReject } from "../hooks/use-page-reject";
import type { ReplyWords } from "../lib/reply-words";
import type { AgentRun } from "../schemas/agent-run-schema";

export type RunRejectDialogProps = {
  run: AgentRun;
  replyWords: ReplyWords;
  reject: RejectWords;
  source: RejectSource;
  onClose: (decided: boolean) => void;
};

export function RunRejectDialog(props: RunRejectDialogProps) {
  const { run, replyWords, reject, source, onClose } = props;
  const flow = usePageReject(source, replyWords.toasts, onClose);
  const kind = run.draft?.kind ?? "reply";
  const reasons = useApprovalReasons(kind);
  const thread = inSentence(
    run.delivery.to[0]?.label ?? run.draft?.subject ?? "",
  );
  const subject = rejectText(reject, {
    type: kind,
    context: "page",
    label: fillTemplate(replyWords.actions.rejectLabel, { thread }),
    careAgent: null,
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
// O7 over F3 (F3 §9): the reply's own reasons and words, "the {recipient}" in its line, the draft kept until a rejection.
