"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { ProposalWords } from "../lib/change-proposal-words";
import type {
  ChangeProposal,
  ProposalDecisionBody,
} from "../schemas/change-proposal-schema";
import {
  decideProposal,
  type ProposalStore,
} from "../store/change-proposals-store";

export type ProposalDecisionInput = {
  workspaceId: string;
  proposal: ChangeProposal;
  store: ProposalStore;
  words: ProposalWords;
};

function useDecisionFailure(words: ProposalWords) {
  const { show } = useToast();
  const [conflict, setConflict] = useState(false);
  const failed = (error: AppError, line: string, retry: () => void) => {
    if (error.status === 409 || error.status === 412) return setConflict(true);
    if (error.kind === "rate_limited") {
      const seconds = error.retryAfter ?? 0;
      const message = fillTemplate(words.toasts.rateLimited, { seconds });
      return void show({ tone: "alert", message, retryAfter: seconds });
    }
    const action = { label: words.toasts.retry, onAct: retry };
    show({ tone: "alert", message: line, action });
  };
  return { show, failed, conflict, setConflict };
}

export function useProposalDecision(input: ProposalDecisionInput) {
  const { workspaceId, store, words, proposal } = input;
  const { show, failed, conflict, setConflict } = useDecisionFailure(words);
  const [busy, setBusy] = useState(false);
  const [announced, setAnnounced] = useState("");

  const send = async (body: ProposalDecisionBody) => {
    setBusy(true);
    const outcome = await decideProposal(store, workspaceId, body);
    setBusy(false);
    if (!outcome.ok) return outcome;
    const approved = body.decision === "approved";
    setConflict(false);
    setAnnounced(approved ? words.liveApproved : words.liveRejected);
    const line = approved ? words.toasts.approved : words.toasts.rejected;
    const summary = displayName(proposal.summary);
    show({ tone: "status", message: fillTemplate(line, { summary }) });
    return outcome;
  };

  const approve = async (): Promise<void> => {
    const hash = store.getState().resource.data?.approval.content_hash;
    if (!hash) return;
    const outcome = await send({ decision: "approved", content_hash: hash });
    if (outcome.ok) return;
    const line = words.toasts.approveFailed;
    failed(outcome.error, line, () => void approve());
  };

  return { approve, send, failed, busy, conflict, announced };
}

export type ProposalDecisionFlow = ReturnType<typeof useProposalDecision>;
// D14's decision (D14 §7): approve or a rejection's body, its toasts and live line, and the conflict banner on 409 or 412.
