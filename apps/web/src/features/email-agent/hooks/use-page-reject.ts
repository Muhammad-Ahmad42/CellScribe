"use client";

import { approvalReasonCodeValues } from "@cellscribe/contracts";
import { useState } from "react";

import {
  IDLE_REJECT,
  type RejectClose,
  type RejectStatus,
  type RejectValues,
  rejectOutcome,
  useRejectDraft,
} from "@/lib/approvals";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { BoundDecision } from "../lib/bound-decision";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply, ReplyApproval } from "../schemas/reply-schema";

export interface RejectSource {
  approval: () => ReplyApproval | null;
  decide: (bound: BoundDecision) => Promise<WriteOutcome<Reply>>;
}

type Words = ReplyWords["toasts"];

const CLOSE_TOAST = {
  decided: "alreadyDecided",
  gone: "gone",
  forbidden: "rejectForbidden",
} as const satisfies Record<RejectClose, keyof Words>;

function rejection(
  approval: ReplyApproval,
  { reasonCode, note }: RejectValues,
): BoundDecision | null {
  const code = approvalReasonCodeValues.find((each) => each === reasonCode);
  if (!code) return null;
  return {
    approvalId: approval.id,
    body: {
      decision: "rejected",
      content_hash: approval.content_hash,
      reason_code: code,
      ...(note ? { note } : {}),
    },
  };
}

export function usePageReject(
  source: RejectSource,
  words: Words,
  close: (decided: boolean) => void,
) {
  const [opened] = useState(source.approval);
  const [seen, setSeen] = useState(opened?.content_hash ?? null);
  const draft = useRejectDraft(opened?.id ?? null);
  const { show } = useToast();
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const showChanged = () => {
    setSeen(source.approval()?.content_hash ?? null);
    setStatus({ kind: "changed" });
  };
  const submit = async (values: RejectValues) => {
    const approval = source.approval();
    if (!approval) return;
    if (approval.content_hash !== seen) return showChanged();
    const bound = rejection(approval, values);
    if (!bound) return;
    setStatus({ kind: "sending" });
    const outcome = await source.decide(bound);
    if (outcome.ok) return settle(null);
    const result = rejectOutcome(outcome.error);
    if (result.close) return settle(result.close);
    if (result.status.kind === "changed") showChanged();
    else setStatus(result.status);
  };
  const settle = (reason: RejectClose | null) => {
    draft.drop();
    if (reason) {
      const tone = reason === "forbidden" ? "alert" : "status";
      show({ tone, message: words[CLOSE_TOAST[reason]] });
    }
    close(reason === null);
  };
  return { status, draft, submit };
}
// O7 opened from F5 (O7 §3, §8): the current approval is read at submit and a hash not seen before shows the changed banner first.
