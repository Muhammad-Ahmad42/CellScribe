"use client";

import type { LeaveReason } from "@/lib/unsaved";

import { ConfirmDialog } from "./confirm-dialog";
import type { UnsavedWords } from "./unsaved-words";

export type UnsavedDialogProps = {
  reason: LeaveReason;
  words: UnsavedWords;
  onAnswer: (leave: boolean) => void;
};

export function UnsavedDialog({ reason, words, onAnswer }: UnsavedDialogProps) {
  const { title, body, confirm } = words[reason];
  return (
    <ConfirmDialog
      open
      title={title}
      body={body}
      keepLabel={words.stay}
      confirmLabel={confirm}
      onConfirm={() => onAnswer(true)}
      onOpenChange={(open) => {
        if (!open) onAnswer(false);
      }}
    />
  );
}
// The guard's question (06 §10): what would be lost or kept, "Stay" first, and the way on.
