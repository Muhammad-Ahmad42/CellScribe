"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { ProposalRejectDialog } from "./proposal-reject-dialog";

type DialogProps = ComponentProps<typeof ProposalRejectDialog>;

const dialog = createChunk<DialogProps>(
  async () => (await import("./proposal-reject-dialog")).ProposalRejectDialog,
);

export function ProposalReject({
  open,
  ...rest
}: DialogProps & { open: boolean }) {
  const view = useOpenedPart(dialog, {
    open,
    failed: rest.reject.openFailed,
    onFailed: rest.onClose,
  });
  if (!open || !view) return null;
  return createElement(view, rest);
}
// O7 over D14 as the card mounts it (B69): loaded on the first Reject; a failed load says so in a toast.
