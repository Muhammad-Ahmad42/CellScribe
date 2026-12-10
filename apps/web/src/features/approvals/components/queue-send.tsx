"use client";

import { ConfirmSend } from "@/components/overlays/confirm-send";
import { type RejectWords, sendText } from "@/lib/approvals";

import { useQueueSend } from "../hooks/use-queue-send";
import type { Sending } from "../hooks/use-send-opener";
import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalSubjectType } from "../schemas/approval-schema";

type QueueSendProps = {
  words: ApprovalWords;
  reject: RejectWords;
  type: ApprovalSubjectType | null;
  sending: Sending | null;
  onDone: () => void;
};

export function QueueSend(props: QueueSendProps) {
  const { words, reject, type, sending, onDone } = props;
  const send = useQueueSend(words, type, sending, onDone);
  return (
    <ConfirmSend
      opening={send.opening}
      words={sendText(reject, "external_reply")}
      decide={send.decide}
      onClose={send.close}
    />
  );
}
// O6 over E7 (E7 §9, B69): loaded on the first "Approve and send" of an external reply; Cancel returns focus to the card's button.
