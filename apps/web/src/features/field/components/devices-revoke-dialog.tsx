"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { fillTemplate } from "@/lib/format";

import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";

export type DevicesRevokeDialogProps = {
  words: DevicesWords["revokeDialog"];
  view: DeviceView;
  onConfirm: () => void;
  onClose: () => void;
};

export function DevicesRevokeDialog(props: DevicesRevokeDialogProps) {
  const { words, view, onConfirm, onClose } = props;
  const named = { owner: view.owner, model: view.model, value: view.owner };
  return (
    <ConfirmDialog
      open
      title={words.title}
      body={fillTemplate(words.body, named)}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      typed={{
        value: view.owner,
        label: fillTemplate(words.typed, named),
        reason: words.reason,
        mismatch: words.mismatch,
      }}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13 over J16's "Revoke" (J16 §9), long form: the owner's name typed, what is lost, and that the audit log keeps a record.
