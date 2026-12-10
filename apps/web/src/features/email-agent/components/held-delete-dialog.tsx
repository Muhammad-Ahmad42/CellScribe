"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { fillTemplate } from "@/lib/format";

import type { QuarantineWords } from "../lib/quarantine-words";

export type HeldDeleteDialogProps = {
  words: QuarantineWords["delete"];
  address: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function HeldDeleteDialog(props: HeldDeleteDialogProps) {
  const { words, address, onConfirm, onClose } = props;
  return (
    <ConfirmDialog
      open
      title={words.title}
      body={fillTemplate(words.body, { address })}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13 over F7 (F7 §9), its short form: "Delete this email?" with "Keep the email" and "Delete email", no name to type.
