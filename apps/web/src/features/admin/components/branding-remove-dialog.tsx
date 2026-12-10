"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";

import type { BrandingWords } from "../lib/branding-words";

export type BrandingRemoveDialogProps = {
  words: BrandingWords["remove"];
  onConfirm: () => void;
  onClose: () => void;
};

export function BrandingRemoveDialog(props: BrandingRemoveDialogProps) {
  const { words, onConfirm, onClose } = props;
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
// O13's short form over J20's "Remove the logo" (J20 §9): what reports show afterwards, and nothing removed until confirmed.
