"use client";

import { type RefObject, useMemo, useState } from "react";

import { sendIsHeld } from "@/lib/external-sends";
import { useToast } from "@/lib/toasts";

import type { BoundDecision } from "../lib/bound-decision";
import { hasExternalPerson } from "../lib/external-recipients";
import type { ReplyWords } from "../lib/reply-words";
import { bindRunApproval, runStillWaiting } from "../lib/run-bound";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { AgentRunStore } from "../store/agent-run-store";
import {
  approveRunBound,
  decideRunBound,
  type RunDecisionContext,
} from "./decide-run";
import type { RejectSource } from "./use-page-reject";
import { useRunSend } from "./use-run-send";

export function useRunDecision(
  store: AgentRunStore,
  run: AgentRun,
  workspaceId: string,
  words: ReplyWords,
  banner: RefObject<HTMLDivElement | null>,
) {
  const { show } = useToast();
  const [sent, setSent] = useState<BoundDecision | null>(null);
  const [changed, setChanged] = useState(false);
  const toasts = words.toasts;
  const context = useMemo<RunDecisionContext>(
    () => ({ store, workspaceId, toasts, banner, show, setSent, setChanged }),
    [store, workspaceId, toasts, banner, show],
  );
  const send = useRunSend(context, toasts, show);
  const approve = () => {
    const bound = bindRunApproval(run);
    const kind = run.draft?.kind ?? "external_reply";
    if (!bound || sendIsHeld(kind)) return;
    if (kind === "external_reply" || hasExternalPerson(run.delivery))
      return send.open(bound.approvalId);
    void approveRunBound(context, bound);
  };
  const source = useMemo<RejectSource>(
    () => ({
      approval: () => store.getState().resource.data?.release?.approval ?? null,
      decide: async (bound) => {
        const outcome = await decideRunBound(context, bound);
        return outcome.ok ? { ok: true, data: null } : outcome;
      },
    }),
    [store, context],
  );
  const locked = sent !== null && runStillWaiting(run, sent);
  const kind = sent?.body.decision === "rejected" ? "reject" : "approve";
  const pending = locked ? kind : null;
  return { pending, changed, approve, source, send } as const;
}
// F3's decision (F3 §7): what was shown is bound at the press, the buttons stay locked until the run no longer waits, 412 shows changed.
