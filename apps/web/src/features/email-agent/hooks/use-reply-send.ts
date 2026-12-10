"use client";

import { useState } from "react";

import type { SendOpening } from "@/components/overlays/confirm-send";
import { type SendDecide, sendClosesOnFailure } from "@/lib/approvals";
import type { ToastInput } from "@/lib/toasts";

import { replyFailureToast } from "../lib/decision-toast";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { type DecisionContext, decideBound } from "./decide-bound";

export function useReplySend(
  context: DecisionContext,
  reply: Reply,
  toasts: ReplyWords["toasts"],
  show: (toast: ToastInput) => void,
) {
  const [opening, setOpening] = useState<SendOpening | null>(null);
  const open = (approvalId: string) => {
    const editable = reply.allowed_actions.includes("edit");
    setOpening({
      approvalId,
      subjectType: "external_reply",
      secondary: editable ? "back" : "cancel",
    });
  };
  const decide: SendDecide = async (contentHash) => {
    const approvalId = opening?.approvalId ?? "";
    const body = { decision: "approved" as const, content_hash: contentHash };
    const outcome = await decideBound(context, { approvalId, body });
    if (!outcome.ok && outcome.error.status === 412) context.setChanged(false);
    if (!outcome.ok && sendClosesOnFailure(outcome.error)) {
      const toast = replyFailureToast(toasts, outcome.error, () => undefined);
      if (toast) show(toast);
    }
    return outcome;
  };
  return { opening, open, decide, close: () => setOpening(null) };
}
// O6 over F5 (F5 §9): opened by "Approve and send" on an external reply; it decides on the hash O6 showed, and a closing failure toasts.
