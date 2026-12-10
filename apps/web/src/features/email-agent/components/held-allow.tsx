"use client";

import { createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { ActionButton } from "@/components/ui/action-button";
import { createChunk } from "@/lib/chunks";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { HeldAllowDialogProps } from "./held-allow-dialog";

const dialog = createChunk<HeldAllowDialogProps>(
  async () => (await import("./held-allow-dialog")).HeldAllowDialog,
);

const BUTTON_ID = "held-allow";

type HeldAllowProps = {
  words: QuarantineWords;
  address: string;
  allowed: boolean;
  reason: string | undefined;
  busy: boolean;
  onAllow: () => void;
};

export function HeldAllow(props: HeldAllowProps) {
  const { words, address, allowed, reason, busy, onAllow } = props;
  const [open, setOpen] = useState(false);
  const view = useOpenedPart(dialog, {
    open,
    failed: words.allow.openFailed,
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
        className="max-tablet:w-full"
        allowed={allowed && !busy}
        reason={reason}
        loading={busy}
        onClick={() => setOpen(true)}
      >
        {words.actions.allow}
      </ActionButton>
      {open && view
        ? createElement(view, {
            words: words.allow,
            address,
            onConfirm: () => {
              setOpen(false);
              onAllow();
            },
            onClose: close,
          })
        : null}
    </>
  );
}
// "Add the sender" and O13 (P227): the dialog loads as it opens; confirm sends the write, close returns focus.
