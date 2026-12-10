"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { displayName, fillTemplate } from "@/lib/format";

import type { IntegrationsWords } from "../lib/integrations-words";

export type ApiKeyRevokeDialogProps = {
  name: string;
  words: IntegrationsWords["revokeDialog"];
  onConfirm: () => void;
  onClose: () => void;
};

export function ApiKeyRevokeDialog(props: ApiKeyRevokeDialogProps) {
  const { name, words, onConfirm, onClose } = props;
  const shown = displayName(name);
  return (
    <ConfirmDialog
      open
      title={words.title}
      body={fillTemplate(words.body, { name: shown })}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      typed={{
        value: name,
        label: fillTemplate(words.typed, { name: shown }),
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
// O13's long form over J15's "Revoke" (J15 §9): the key's name typed to confirm, and nothing revoked until it matches.
