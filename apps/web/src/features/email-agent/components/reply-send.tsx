"use client";

import { useEffect, useRef } from "react";

import { ConfirmSend } from "@/components/overlays/confirm-send";
import { type RejectWords, sendText } from "@/lib/approvals";

import type { useReplySend } from "../hooks/use-reply-send";

type ReplySendProps = {
  send: ReturnType<typeof useReplySend>;
  reject: RejectWords;
  onBack: () => void;
  onSent: () => void;
};

export function ReplySend({ send, reject, onBack, onSent }: ReplySendProps) {
  const sent = useRef(false);
  const { opening } = send;
  useEffect(() => {
    if (opening !== null || !sent.current) return;
    sent.current = false;
    onSent();
  }, [opening, onSent]);
  return (
    <ConfirmSend
      opening={send.opening}
      words={sendText(reject, "external_reply")}
      decide={send.decide}
      onClose={(close) => {
        sent.current = close.kind === "sent";
        send.close();
        if (close.kind === "back") onBack();
      }}
    />
  );
}
// O6 over F5 (F5 §9, B69): confirms an external reply; "Back to edit" reopens the editor, a send focuses the banner after O6.
