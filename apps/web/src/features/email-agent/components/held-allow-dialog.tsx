"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { fillTemplate } from "@/lib/format";

import type { QuarantineWords } from "../lib/quarantine-words";

export type HeldAllowDialogProps = {
  words: QuarantineWords["delete"];
  address: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function HeldAllowDialog(props: HeldAllowDialogProps) {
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
// O13 over F7 "Add the sender to the allowlist" (P227): the sender is named, and nothing is added until the engineer confirms.
