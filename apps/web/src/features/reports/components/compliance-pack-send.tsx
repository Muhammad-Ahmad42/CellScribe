"use client";

import {
  ConfirmSend,
  type SendOpening,
} from "@/components/overlays/confirm-send";
import {
  type RejectWords,
  type SendClose,
  type SendDecide,
  sendText,
} from "@/lib/approvals";

type CompliancePackSendProps = {
  opening: SendOpening | null;
  reject: RejectWords;
  decide: SendDecide;
  onClose: (how: SendClose) => void;
};

export function CompliancePackSend({
  opening,
  reject,
  decide,
  onClose,
}: CompliancePackSendProps) {
  return (
    <ConfirmSend
      opening={opening}
      words={sendText(reject, "compliance_pack")}
      decide={decide}
      onClose={onClose}
    />
  );
}
// O6 over G3 (G3 §9): the pack's recipients and message as they will arrive; nothing is sent until it confirms; Cancel returns focus.
