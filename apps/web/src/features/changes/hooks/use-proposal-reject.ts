"use client";

import { approvalReasonCodeValues } from "@cellscribe/contracts";
import { useState } from "react";

import {
  IDLE_REJECT,
  type RejectStatus,
  type RejectValues,
  rejectOutcome,
  useRejectDraft,
} from "@/lib/approvals";

import type { ProposalWords } from "../lib/change-proposal-words";
import type {
  ChangeProposal,
  ProposalDecisionBody,
} from "../schemas/change-proposal-schema";
import type { ProposalDecisionFlow } from "./use-proposal-decision";

function rejection(
  hash: string,
  { reasonCode, note }: RejectValues,
): ProposalDecisionBody | null {
  const code = approvalReasonCodeValues.find((each) => each === reasonCode);
  if (!code) return null;
  const text = note.trim();
  return {
    decision: "rejected",
    content_hash: hash,
    reason_code: code,
    ...(text ? { note: text } : {}),
  };
}

export function useProposalReject(
  proposal: ChangeProposal,
  flow: ProposalDecisionFlow,
  words: ProposalWords,
  close: () => void,
) {
  const draft = useRejectDraft(proposal.approval.id);
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const submit = async (values: RejectValues): Promise<void> => {
    const body = rejection(proposal.approval.content_hash, values);
    if (!body) return;
    setStatus({ kind: "sending" });
    const outcome = await flow.send(body);
    if (outcome.ok) {
      draft.drop();
      return close();
    }
    const result = rejectOutcome(outcome.error);
    const line = words.toasts.rejectFailed;
    flow.failed(outcome.error, line, () => void submit(values));
    if (result.close) return close();
    setStatus(result.status);
  };
  return { status, draft, submit };
}
// O7 over D14 (D14 §7, §9): the reason sent with the proposal's hash; a failure keeps what was typed, 409, 404 and 403 close it.
