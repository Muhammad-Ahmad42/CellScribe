"use client";

import { type RefObject, useState } from "react";

import type { SendOpening } from "@/components/overlays/confirm-send";
import type { SendClose } from "@/lib/approvals";

import { type DecideArgs, usePackApprove } from "./use-pack-approve";

type Banner = RefObject<HTMLDivElement | null>;

export function usePackDecide(args: DecideArgs & { banner: Banner }) {
  const { store, banner } = args;
  const flow = usePackApprove(args);
  const [sending, setSending] = useState<SendOpening | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const focusBanner = () =>
    requestAnimationFrame(() => banner.current?.focus());
  const openSend = () => {
    const pack = store.getState().resource.data;
    if (!pack?.approval) return;
    flow.begin(pack.label);
    setSending({
      approvalId: pack.approval.id,
      subjectType: "compliance_pack",
      secondary: "cancel",
    });
  };
  const closeSend = (how: SendClose) => {
    setSending(null);
    if (how.kind === "sent") focusBanner();
  };
  const closeReject = (decided: boolean) => {
    setRejecting(false);
    if (decided) focusBanner();
  };
  return {
    sending,
    openSend,
    closeSend,
    approve: flow.approve,
    decide: flow.decide,
    changed: flow.changed,
    rejecting,
    openReject: () => setRejecting(true),
    closeReject,
  };
}
// G3's openers (G3 §9): O6 for Approve and send and O7 for Reject; a decision moves focus to the state banner.
