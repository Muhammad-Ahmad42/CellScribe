"use client";

import type { useComplaintEditor } from "../hooks/use-complaint-editor";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ComplaintCheckingCard } from "./complaint-checking-card";
import { ComplaintDraftCard } from "./complaint-draft-card";
import { ComplaintFindingsCard } from "./complaint-findings-card";
import { ComplaintMessageCard } from "./complaint-message-card";

type ComplaintMainProps = {
  complaint: Complaint;
  words: ComplaintWords;
  userId: string | null;
  zone: string;
  now: number;
  pending: boolean;
  editor: ReturnType<typeof useComplaintEditor>;
  onSend: () => void;
};

export function ComplaintMain(props: ComplaintMainProps) {
  const { complaint, words, zone, now, editor } = props;
  const { draft, state } = complaint;
  const unfinished = state === "checking" || state === "failed";
  return (
    <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
      <ComplaintMessageCard {...{ complaint, words, zone, now }} />
      {unfinished ? null : (
        <ComplaintFindingsCard complaint={complaint} words={words} />
      )}
      {unfinished || !draft ? (
        <ComplaintCheckingCard complaint={complaint} words={words} />
      ) : (
        <ComplaintDraftCard
          complaint={complaint}
          draft={draft}
          words={words}
          userId={props.userId}
          zone={zone}
          pending={props.pending}
          editor={editor}
          onSend={props.onSend}
        />
      )}
    </div>
  );
}
// F8's main column (F8 §4.2): the complaint, what CellScribe found, and the draft, or the checking card while there is no draft yet.
