"use client";

import { type ComponentProps, createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import type { RejectWords } from "@/lib/approvals";
import { createChunk } from "@/lib/chunks";

import type { useReplyDecision } from "../hooks/use-reply-decision";
import type { useReplyEditor } from "../hooks/use-reply-editor";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { DraftReplyCard } from "./draft-reply-card";
import { IncomingEmailCard } from "./incoming-email-card";
import type { PageRejectDialog } from "./page-reject-dialog";
import { ReplySend } from "./reply-send";

const dialog = createChunk<ComponentProps<typeof PageRejectDialog>>(
  async () => (await import("./page-reject-dialog")).PageRejectDialog,
);

type ReplyMainProps = {
  reply: Reply;
  words: ReplyWords;
  reject: RejectWords;
  userId: string | null;
  zone: string;
  now: number;
  decision: ReturnType<typeof useReplyDecision>;
  editor: ReturnType<typeof useReplyEditor>;
  onFigure: (factId: string, trigger: HTMLElement) => void;
  onDecided: () => void;
};

export function ReplyMain(props: ReplyMainProps) {
  const { reply, words, decision, editor } = props;
  const [rejecting, setRejecting] = useState<HTMLElement | null>(null);
  const closeReject = (decided: boolean) => {
    const trigger = rejecting;
    setRejecting(null);
    requestAnimationFrame(() =>
      decided ? props.onDecided() : trigger?.focus(),
    );
  };
  const view = useOpenedPart(dialog, {
    open: rejecting !== null,
    failed: props.reject.openFailed,
    onFailed: () => closeReject(false),
  });
  return (
    <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
      <IncomingEmailCard
        message={reply.message}
        words={words.incoming}
        zone={props.zone}
        now={props.now}
      />
      <DraftReplyCard
        reply={reply}
        words={words}
        userId={props.userId}
        zone={props.zone}
        pending={decision.pending}
        editing={editor.editing}
        changed={decision.changed}
        editButton={editor.editButton}
        onFigure={props.onFigure}
        onApprove={decision.approve}
        onEdit={() => editor.start()}
        onReject={setRejecting}
      />
      {rejecting && view
        ? createElement(view, {
            reply,
            words,
            reject: props.reject,
            source: decision.source,
            onClose: closeReject,
          })
        : null}
      <ReplySend
        send={decision.send}
        reject={props.reject}
        onBack={() => editor.start()}
        onSent={props.onDecided}
      />
    </div>
  );
}
// F5's main column (F5 §4.1, §9, B69): the email and the draft, and O7, loaded on the first Reject, focus going to the banner after it.
