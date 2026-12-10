"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import { DraftBody } from "./draft-body";
import { DraftChanged } from "./draft-changed";
import { DraftHead } from "./draft-head";
import { DraftMeta } from "./draft-meta";
import { HeldBanner } from "./held-banner";
import type { ReplyPending } from "./reply-actions";
import { RunDraftActions } from "./run-draft-actions";
import { RunDraftNotes } from "./run-draft-notes";

type RunDraftCardProps = {
  run: AgentRun;
  words: RunWords;
  replyWords: ReplyWords;
  userId: string | null;
  zone: string;
  workspaceId: string;
  pending: ReplyPending;
  changed: boolean;
  onFigure: (factId: string, trigger: HTMLElement) => void;
  onApprove: () => void;
  onReject: (trigger: HTMLElement) => void;
};

export function RunDraftCard(props: RunDraftCardProps) {
  const { run, words, replyWords, pending } = props;
  const headingId = useId();
  const { draft } = run;
  if (!draft) return null;
  const waiting = run.release?.approval?.status === "pending";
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
          words={replyWords}
          userId={props.userId}
          zone={props.zone}
          editing={false}
        />
        <DraftMeta draft={draft} words={replyWords.draft} />
        <DraftBody
          draft={draft}
          words={replyWords}
          editing={null}
          onFigure={props.onFigure}
        />
        <RunDraftNotes draft={draft} words={words.draft} />
        {waiting ? (
          <>
            {props.changed ? <DraftChanged words={replyWords.editor} /> : null}
            <HeldBanner check={draft.number_check} words={replyWords.draft} />
            <RunDraftActions
              run={run}
              replyId={draft.reply_id}
              label={run.delivery.to[0]?.label ?? draft.subject}
              words={words}
              actions={replyWords.actions}
              workspaceId={props.workspaceId}
              pending={pending}
              onApprove={props.onApprove}
              onReject={props.onReject}
            />
          </>
        ) : null}
      </article>
    </Card>
  );
}
// F3's Draft reply card (F3 §4.1): F5's head, subject and text, what it drew on, and the actions while its approval waits.
