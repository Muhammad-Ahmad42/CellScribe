"use client";

import { type ComponentProps, createElement } from "react";

import type { SendClose, SendDecide, SendText } from "@/lib/approvals";
import { createChunk } from "@/lib/chunks";

import type { ConfirmSendDialog, SendOpening } from "./confirm-send-dialog";
import { useOpenedPart } from "./use-opened-part";
import { useReturnFocus } from "./use-return-focus";

export type { SendOpening };

const dialog = createChunk<ComponentProps<typeof ConfirmSendDialog>>(
  async () => (await import("./confirm-send-dialog")).ConfirmSendDialog,
);

type ConfirmSendProps = {
  opening: SendOpening | null;
  words: SendText;
  decide: SendDecide;
  onClose: (close: SendClose) => void;
};

export function ConfirmSend({ opening, ...rest }: ConfirmSendProps) {
  const open = opening !== null;
  const returnFocus = useReturnFocus(open);
  const onClose = (close: SendClose) => {
    rest.onClose(close);
    if (close.kind === "cancel") returnFocus();
  };
  const view = useOpenedPart(dialog, {
    open,
    failed: rest.words.openFailed,
    onFailed: () => onClose({ kind: "cancel" }),
  });
  if (!opening || !view) return null;
  return createElement(view, {
    key: opening.approvalId,
    opening,
    ...rest,
    onClose,
  });
}
// O6 as an opener mounts it (B69): its code loads when a send is first confirmed; Cancel returns focus; a failed load says so in a toast.
