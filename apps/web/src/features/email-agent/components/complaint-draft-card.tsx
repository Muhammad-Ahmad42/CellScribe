"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { displayName } from "@/lib/format";

import type { useComplaintEditor } from "../hooks/use-complaint-editor";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint, ComplaintDraft } from "../schemas/complaint-schema";
import { ComplaintActions } from "./complaint-actions";
import { ComplaintDraftBody } from "./complaint-draft-body";
import { ComplaintDraftHead } from "./complaint-draft-head";
import { ComplaintHeldBanner } from "./complaint-held-banner";

const WITH_ACTIONS: ReadonlySet<Complaint["state"]> = new Set([
  "needs_reply",
  "returned",
  "waiting_for_approval",
]);

type ComplaintDraftCardProps = {
  complaint: Complaint;
  draft: ComplaintDraft;
  words: ComplaintWords;
  userId: string | null;
  zone: string;
  pending: boolean;
  editor: ReturnType<typeof useComplaintEditor>;
  onSend: () => void;
};

export function ComplaintDraftCard(props: ComplaintDraftCardProps) {
  const { complaint, draft, words, editor } = props;
  const headingId = useId();
  const { view } = words;
  const actions = !editor.editing && WITH_ACTIONS.has(complaint.state);
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-card-loose"
    >
      <article aria-labelledby={headingId}>
        <ComplaintDraftHead
          id={headingId}
          draft={draft}
          words={words}
          userId={props.userId}
          zone={props.zone}
          editing={editor.editing !== null}
        />
        <div className="flex flex-col gap-1 border-b border-border pb-3 text-secondary">
          <span>
            <span className="text-text-muted">{view.draft.subject}</span>{" "}
            {displayName(draft.subject)}
          </span>
          <span>
            <span className="text-text-muted">{view.draft.to}</span>{" "}
            {displayName(draft.to_label)}
          </span>
        </div>
        <ComplaintDraftBody
          draft={draft}
          words={words}
          editing={editor.editing}
        />
        {actions ? (
          <>
            <ComplaintHeldBanner draft={draft} words={view.draft} />
            <ComplaintActions
              complaint={complaint}
              words={words}
              pending={props.pending}
              dirty={editor.dirty}
              editButton={editor.editButton}
              onSend={props.onSend}
              onEdit={() => editor.start()}
            />
            <span className="-mt-action-hint-pull text-meta text-text-muted">
              {view.draft.hint}
            </span>
          </>
        ) : null}
      </article>
    </Card>
  );
}
// The draft reply (F8 §4.2): its head, subject and recipient, the text or the editor, and the actions while it can still be sent.
