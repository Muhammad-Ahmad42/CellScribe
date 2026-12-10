"use client";

import { ActionButton } from "@/components/ui/action-button";

import { revokeId, revokeLabel, revokeReason } from "../lib/api-keys-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";

type ApiKeyRevokeButtonProps = {
  keyRow: ApiKey;
  words: IntegrationsWords["keys"];
  onRevoke: (key: ApiKey) => void;
};

export function ApiKeyRevokeButton(props: ApiKeyRevokeButtonProps) {
  const { keyRow, words, onRevoke } = props;
  return (
    <ActionButton
      id={revokeId(keyRow.id)}
      size="sm"
      kind="tertiary"
      className="max-tablet:w-full"
      allowed={keyRow.allowed_actions.includes("revoke")}
      reason={revokeReason(keyRow)}
      aria-label={revokeLabel(keyRow, words)}
      onClick={() => onRevoke(keyRow)}
    >
      {words.revoke}
    </ActionButton>
  );
}
// A key's "Revoke" (J15 §7): named for the key, disabled with its reason when withheld; it opens O13, nothing is sent here.
