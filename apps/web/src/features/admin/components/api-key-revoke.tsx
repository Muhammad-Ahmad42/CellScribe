"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { revokeId } from "../lib/api-keys-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";
import type { ApiKeyRevokeDialogProps } from "./api-key-revoke-dialog";

const dialog = createChunk<ApiKeyRevokeDialogProps>(
  async () => (await import("./api-key-revoke-dialog")).ApiKeyRevokeDialog,
);

type ApiKeyRevokeProps = {
  revoking: ApiKey | null;
  words: IntegrationsWords["revokeDialog"];
  onConfirm: (key: ApiKey) => void;
  onClose: () => void;
};

const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

export function ApiKeyRevoke(props: ApiKeyRevokeProps) {
  const { revoking, words, onConfirm, onClose } = props;
  const view = useOpenedPart(dialog, {
    open: revoking !== null,
    failed: words.openFailed,
    onFailed: onClose,
  });
  if (!revoking || !view) return null;
  return createElement(view, {
    name: revoking.name,
    words,
    onConfirm: () => {
      onClose();
      onConfirm(revoking);
    },
    onClose: () => {
      onClose();
      focusLater(revokeId(revoking.id));
    },
  });
}
// J15's O13 opener (J15 §7, §9): the dialog loads as it opens; Cancel and Escape return focus to Revoke, confirming sends the delete.
