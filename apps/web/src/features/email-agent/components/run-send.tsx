"use client";

import { ConfirmSend } from "@/components/overlays/confirm-send";
import { type RejectWords, sendText } from "@/lib/approvals";

import type { useRunSend } from "../hooks/use-run-send";

type RunSendProps = {
  send: ReturnType<typeof useRunSend>;
  reject: RejectWords;
};

export function RunSend({ send, reject }: RunSendProps) {
  return (
    <ConfirmSend
      opening={send.opening}
      words={sendText(reject, "external_reply")}
      decide={send.decide}
      onClose={send.close}
    />
  );
}
// O6 over F3 (F3 §9, B69): mounted by the draft card's "Approve and send" on an external reply; its secondary reads "Cancel".
