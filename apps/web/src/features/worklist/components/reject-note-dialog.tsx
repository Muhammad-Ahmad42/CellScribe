"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import { type RejectWords, rejectText } from "@/lib/approvals";

import type { useNoteReject } from "../hooks/use-note-reject";

type RejectNoteDialogProps = {
  flow: ReturnType<typeof useNoteReject>;
  words: RejectWords;
};

export function RejectNoteDialog({ flow, words }: RejectNoteDialogProps) {
  return (
    <RejectDialog
      open={flow.open}
      subject={rejectText(words, { type: "note", context: "page" })}
      reasons={flow.reasons.reasons}
      reasonsFailed={flow.reasons.failed}
      status={flow.status}
      draft={flow.draft.draft}
      onDraftChange={flow.draft.keep}
      onSubmit={(values) => void flow.submit(values)}
      onClose={flow.close}
    />
  );
}
// O7 over D4 (D4 §9): the reject dialog worded for a note on its page, with its reasons and draft; its chunk loads on first opening.
