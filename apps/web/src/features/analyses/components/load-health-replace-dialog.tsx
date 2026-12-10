"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";

export type LoadHealthReplaceDialogProps = {
  title: string;
  body: string;
  keep: string;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function LoadHealthReplaceDialog(props: LoadHealthReplaceDialogProps) {
  const { title, body, keep, confirm, onConfirm, onClose } = props;
  return (
    <ConfirmDialog
      open
      title={title}
      body={body}
      keepLabel={keep}
      confirmLabel={confirm}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13 over E4 (E4 §9), its short form: "Replace {file}?" with "Keep the current file" and "Replace the file", no name to type.
