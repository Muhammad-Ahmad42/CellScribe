"use client";

import { createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { ActionButton } from "@/components/ui/action-button";
import { createChunk } from "@/lib/chunks";

import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";
import type { CancelDialogProps } from "./cancel-dialog";

const dialog = createChunk<CancelDialogProps>(
  async () => (await import("./cancel-dialog")).CancelDialog,
);

const BUTTON_ID = "run-cancel";

type CancelRunProps = {
  run: Run;
  words: ProgressWords;
  onCancel: () => void;
};

function reasonOf(run: Run, words: ProgressWords) {
  if (run.state === "stopping") return words.stoppingReason;
  return run.withheld_actions.find(({ action }) => action === "cancel")?.reason;
}

export function CancelRun({ run, words, onCancel }: CancelRunProps) {
  const [open, setOpen] = useState(false);
  const view = useOpenedPart(dialog, {
    open,
    failed: words.dialog.openFailed,
    onFailed: () => setOpen(false),
  });
  const allowed = run.allowed_actions.includes("cancel");
  const reason = reasonOf(run, words);
  if (!allowed && !reason) return null;
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(BUTTON_ID)?.focus());
  };
  return (
    <>
      <ActionButton
        id={BUTTON_ID}
        kind="danger-quiet"
        allowed={allowed}
        reason={reason}
        onClick={() => setOpen(true)}
      >
        {words.cancel}
      </ActionButton>
      {open && view
        ? createElement(view, {
            words: words.dialog,
            onConfirm: () => {
              setOpen(false);
              onCancel();
            },
            onClose: close,
          })
        : null}
    </>
  );
}
// "Cancel analysis" and O13 (E5 §7, §9): the dialog loads as it opens; on confirm the cancel is sent, on close focus returns to the button.
