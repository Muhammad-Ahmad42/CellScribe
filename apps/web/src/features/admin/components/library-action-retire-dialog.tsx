"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { fillTemplate } from "@/lib/format";

import type { ActionLibraryWords } from "../lib/action-library-words";

export type LibraryActionRetireDialogProps = {
  title: string;
  words: ActionLibraryWords["retire"];
  onConfirm: () => void;
  onClose: () => void;
};

export function LibraryActionRetireDialog(
  props: LibraryActionRetireDialogProps,
) {
  const { title, words, onConfirm, onClose } = props;
  return (
    <ConfirmDialog
      open
      title={words.title}
      body={fillTemplate(words.body, { title })}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13's short form over J13's Retire (J13 §9): what retiring does to new and earlier notes, and nothing retired until confirmed.
