"use client";

import { useEffect, useRef, useState } from "react";

import type { SendOpening } from "@/components/overlays/confirm-send";
import {
  type SendClose,
  type SendDecide,
  sendClosesOnFailure,
} from "@/lib/approvals";
import type { ToastInput } from "@/lib/toasts";

import { replyFailureToast } from "../lib/decision-toast";
import type { ReplyWords } from "../lib/reply-words";
import { decideRunBound, type RunDecisionContext } from "./decide-run";

export function useRunSend(
  context: RunDecisionContext,
  toasts: ReplyWords["toasts"],
  show: (toast: ToastInput) => void,
) {
  const [opening, setOpening] = useState<SendOpening | null>(null);
  const open = (approvalId: string) =>
    setOpening({
      approvalId,
      subjectType: "external_reply",
      secondary: "cancel",
    });
  const decide: SendDecide = async (contentHash) => {
    const approvalId = opening?.approvalId ?? "";
    const body = { decision: "approved" as const, content_hash: contentHash };
    const outcome = await decideRunBound(context, { approvalId, body });
    if (!outcome.ok && outcome.error.status === 412) context.setChanged(false);
    if (!outcome.ok && sendClosesOnFailure(outcome.error)) {
      const toast = replyFailureToast(toasts, outcome.error, () => undefined);
      if (toast) show(toast);
    }
    return outcome;
  };
  const sent = useRef(false);
  const { banner } = context;
  useEffect(() => {
    if (opening !== null || !sent.current) return;
    sent.current = false;
    banner.current?.focus();
  }, [opening, banner]);
  const close = (how: SendClose) => {
    sent.current = how.kind === "sent";
    setOpening(null);
  };
  return { opening, open, decide, close };
}
// O6 over F3 (F3 §9): opened by "Approve and send" on an external reply; it decides on the hash O6 showed, and a closing failure toasts.
