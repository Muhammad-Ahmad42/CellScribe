"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";

import type { ProgressWords } from "../lib/progress-words";

export type CancelDialogProps = {
  words: ProgressWords["dialog"];
  onConfirm: () => void;
  onClose: () => void;
};

export function CancelDialog({ words, onConfirm, onClose }: CancelDialogProps) {
  return (
    <ConfirmDialog
      open
      title={words.title}
      body={words.body}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13 over E5 (E5 §9), its short form: "Cancel this analysis?" with "Keep running" and "Cancel analysis", no name to type.
