"use client";

import { type Ref, useId } from "react";

import { Card } from "@/components/ui/card";

import type { DraftEditing } from "../hooks/use-reply-editor";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { DraftBody } from "./draft-body";
import { DraftChanged } from "./draft-changed";
import { DraftHead } from "./draft-head";
import { DraftMeta } from "./draft-meta";
import { HeldBanner } from "./held-banner";
import { ReplyActions, type ReplyPending } from "./reply-actions";

export type DraftReplyCardProps = {
  reply: Reply;
  words: ReplyWords;
  userId: string | null;
  zone: string;
  pending: ReplyPending;
  editing: DraftEditing | null;
  changed: boolean;
  editButton: Ref<HTMLButtonElement>;
  onFigure: (factId: string, trigger: HTMLElement) => void;
  onApprove: () => void;
  onEdit: () => void;
  onReject: (trigger: HTMLElement) => void;
};

export function DraftReplyCard(props: DraftReplyCardProps) {
  const { reply, words, editing, onFigure } = props;
  const headingId = useId();
  const { draft } = reply;
  const decidable = reply.approval?.status === "pending";
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-card-loose"
    >
      <article aria-labelledby={headingId}>
        <DraftHead
          id={headingId}
          draft={draft}
          words={words}
          userId={props.userId}
          zone={props.zone}
          editing={editing !== null}
        />
        <DraftMeta draft={draft} words={words.draft} />
        <DraftBody
          draft={draft}
          words={words}
          editing={editing}
          onFigure={onFigure}
        />
        {editing || !decidable ? null : (
          <>
            {props.changed ? <DraftChanged words={words.editor} /> : null}
            <HeldBanner check={draft.number_check} words={words.draft} />
            <ReplyActions
              reply={reply}
              words={words.actions}
              pending={props.pending}
              editButton={props.editButton}
              onApprove={props.onApprove}
              onEdit={props.onEdit}
              onReject={props.onReject}
            />
            <span className="-mt-action-hint-pull text-meta text-text-muted">
              {words.draft.hint}
            </span>
          </>
        )}
      </article>
    </Card>
  );
}
// The draft reply (F5 §4.1, §4.3): its head, subject and attachment, all of its text or the editor, and the actions while it waits.
