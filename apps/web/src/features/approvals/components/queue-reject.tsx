"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import type { RejectWords } from "@/lib/approvals";
import { createChunk } from "@/lib/chunks";

import type { Rejecting } from "../hooks/use-reject-opener";
import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalSubjectType } from "../schemas/approval-schema";
import type { QueueRejectDialog } from "./queue-reject-dialog";

export type { Rejecting };

const dialog = createChunk<ComponentProps<typeof QueueRejectDialog>>(
  async () => (await import("./queue-reject-dialog")).QueueRejectDialog,
);

type QueueRejectProps = {
  words: ApprovalWords;
  reject: RejectWords;
  type: ApprovalSubjectType | null;
  rejecting: Rejecting | null;
  onDone: () => void;
};

export function QueueReject({ rejecting, ...rest }: QueueRejectProps) {
  const view = useOpenedPart(dialog, {
    open: rejecting !== null,
    failed: rest.reject.openFailed,
    onFailed: rest.onDone,
  });
  if (!rejecting || !view) return null;
  return createElement(view, { key: rejecting.item.id, rejecting, ...rest });
}
// O7 over E7 (E7 §9, B69): loaded on the first Reject, keyed by the item so each opening starts from its draft; a failed load says so.
