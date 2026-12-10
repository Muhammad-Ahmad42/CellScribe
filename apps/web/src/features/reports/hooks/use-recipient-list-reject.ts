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
import { fillTemplate } from "@/lib/format";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type {
  ListChange,
  ListDecision,
} from "../schemas/recipient-list-admin-schema";

export type ListDecide = (
  approvalId: string,
  body: ListDecision,
) => Promise<WriteOutcome<unknown>>;

type Words = RecipientListWords["toasts"];

const CLOSE_TOAST = {
  decided: "alreadyDecided",
  gone: "gone",
  forbidden: "forbidden",
} as const satisfies Record<RejectClose, keyof Words>;

function rejection(
  change: ListChange,
  values: RejectValues,
): ListDecision | null {
  const code = approvalReasonCodeValues.find(
    (each) => each === values.reasonCode,
  );
  if (!code) return null;
  const note = values.note.trim();
  return {
    decision: "rejected",
    content_hash: change.content_hash,
    reason_code: code,
    ...(note ? { note } : {}),
  };
}

export function useRecipientListReject(
  change: ListChange,
  decide: ListDecide,
  words: Words,
  close: (decided: boolean) => void,
) {
  const draft = useRejectDraft(change.approval.id);
  const { show } = useToast();
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const settle = (reason: RejectClose | null) => {
    draft.drop();
    if (reason) {
      const tone = reason === "forbidden" ? "alert" : "status";
      const message = fillTemplate(words[CLOSE_TOAST[reason]], {
        list: change.list_name,
      });
      show({ tone, message });
    }
    close(reason === null);
  };
  const submit = async (values: RejectValues) => {
    const body = rejection(change, values);
    if (!body) return;
    setStatus({ kind: "sending" });
    const outcome = await decide(change.approval.id, body);
    if (outcome.ok) return settle(null);
    const result = rejectOutcome(outcome.error);
    if (result.close) return settle(result.close);
    setStatus(result.status);
  };
  return { status, draft, submit };
}
// O7 opened from J11 (J11 §9): the change's reason and note sent with its content hash; 409, 404 and 403 close it with a toast.
