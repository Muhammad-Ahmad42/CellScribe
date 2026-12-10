"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import type { WriteOutcome } from "@/lib/store";

import {
  IDLE_REJECT,
  type RejectClose,
  type RejectStatus,
  rejectOutcome,
} from "./reject-outcome";
import { type OutgoingView, useOutgoing } from "./use-outgoing";

export type SendClose =
  | { kind: "sent" }
  | { kind: "cancel" }
  | { kind: "back" }
  | { kind: "closed"; reason: RejectClose };

export const sendClosesOnFailure = (error: AppError): boolean =>
  rejectOutcome(error).close !== undefined;

export type SendDecide = (
  contentHash: string,
) => Promise<WriteOutcome<unknown>>;

type ConfirmSendArgs = {
  approvalId: string;
  decide: SendDecide;
  onClose: (close: SendClose) => void;
};

export type ConfirmSend = {
  outgoing: OutgoingView;
  status: RejectStatus;
  held: boolean;
  press(): void;
};

export function useConfirmSend(args: ConfirmSendArgs): ConfirmSend {
  const { approvalId, decide, onClose } = args;
  const outgoing = useOutgoing(approvalId);
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const { message } = outgoing;
  const held = message
    ? message.number_check.matched < message.number_check.total
    : false;
  const press = () => {
    if (!message || held || status.kind === "sending") return;
    setStatus({ kind: "sending" });
    void decide(message.content_hash).then((outcome) => {
      if (outcome.ok) return onClose({ kind: "sent" });
      const result = rejectOutcome(outcome.error);
      if (result.close)
        return onClose({ kind: "closed", reason: result.close });
      if (result.status.kind === "changed") outgoing.reread();
      setStatus(result.status);
    });
  };
  return { outgoing, status, held, press };
}
// O6's flow (O6 §7, §8): one decision per press with the hash shown; 409, 404 and 403 close it, 412 reads the message again, the rest stay.
