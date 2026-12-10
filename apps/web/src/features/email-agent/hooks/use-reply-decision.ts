"use client";

import { type RefObject, useMemo, useState } from "react";

import { sendIsHeld } from "@/lib/external-sends";
import { useToast } from "@/lib/toasts";

import {
  bindApproval,
  type BoundDecision,
  stillWaiting,
} from "../lib/bound-decision";
import { hasExternalPerson } from "../lib/external-recipients";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import type { ReplyStore } from "../store/reply-store";
import {
  approveBound,
  type DecisionContext,
  decideBound,
} from "./decide-bound";
import type { RejectSource } from "./use-page-reject";
import { useReplySend } from "./use-reply-send";

export function useReplyDecision(
  store: ReplyStore,
  reply: Reply,
  workspaceId: string,
  words: ReplyWords,
  banner: RefObject<HTMLDivElement | null>,
) {
  const { show } = useToast();
  const [sent, setSent] = useState<BoundDecision | null>(null);
  const [changed, setChanged] = useState(false);
  const toasts = words.toasts;
  const context = useMemo<DecisionContext>(
    () => ({ store, workspaceId, toasts, banner, show, setSent, setChanged }),
    [store, workspaceId, toasts, banner, show],
  );
  const send = useReplySend(context, reply, toasts, show);
  const approve = () => {
    const bound = bindApproval(reply);
    if (!bound || sendIsHeld(reply.kind)) return;
    if (reply.kind === "external_reply" || hasExternalPerson(reply.recipients))
      return send.open(bound.approvalId);
    void approveBound(context, bound);
  };
  const source = useMemo<RejectSource>(
    () => ({
      approval: () => store.getState().resource.data?.approval ?? null,
      decide: (bound) => decideBound(context, bound),
    }),
    [store, context],
  );
  const locked = sent !== null && stillWaiting(reply, sent);
  const kind = sent?.body.decision === "rejected" ? "reject" : "approve";
  const pending = locked ? kind : null;
  return { pending, changed, approve, source, send } as const;
}
// F5's decision (F5 §7): what was shown is bound at the press, the buttons stay locked until the reply no longer waits, 412 shows changed.
