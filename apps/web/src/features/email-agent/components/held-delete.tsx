"use client";

import { createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";
import { createChunk } from "@/lib/chunks";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { HeldDeleteDialogProps } from "./held-delete-dialog";

const dialog = createChunk<HeldDeleteDialogProps>(
  async () => (await import("./held-delete-dialog")).HeldDeleteDialog,
);

const BUTTON_ID = "held-delete";

type HeldDeleteProps = {
  words: QuarantineWords;
  address: string;
  allowed: boolean;
  reason: string | undefined;
  busy: boolean;
  onDelete: () => void;
};

export function HeldDelete(props: HeldDeleteProps) {
  const { words, address, allowed, reason, busy, onDelete } = props;
  const [open, setOpen] = useState(false);
  const view = useOpenedPart(dialog, {
    open,
    failed: words.delete.openFailed,
    onFailed: () => setOpen(false),
  });
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(BUTTON_ID)?.focus());
  };
  return (
    <>
      <ActionButton
        id={BUTTON_ID}
        kind="danger-quiet"
        className="max-tablet:order-last max-tablet:w-full"
        aria-label={fillTemplate(words.actions.deleteName, { address })}
        allowed={allowed && !busy}
        reason={reason}
        onClick={() => setOpen(true)}
      >
        {words.actions.delete}
      </ActionButton>
      {open && view
        ? createElement(view, {
            words: words.delete,
            address,
            onConfirm: () => {
              setOpen(false);
              onDelete();
            },
            onClose: close,
          })
        : null}
    </>
  );
}
// "Delete" and O13 (F7 §7, §9): the dialog loads as it opens; on confirm the delete is sent, on close focus returns to the button.
