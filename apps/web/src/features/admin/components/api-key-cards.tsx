"use client";

import { Card } from "@/components/ui/card";
import { displayName } from "@/lib/format";

import { createdText } from "../lib/api-keys-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";
import { ApiKeyExpiry } from "./api-key-expiry";
import { ApiKeyRevokeButton } from "./api-key-revoke-button";
import { ApiKeyScopes } from "./api-key-scopes";

type ApiKeyCardsProps = {
  keys: ApiKey[];
  zone: string;
  words: IntegrationsWords["keys"];
  onRevoke: (key: ApiKey) => void;
};

export function ApiKeyCards(props: ApiKeyCardsProps) {
  const { keys, zone, words, onRevoke } = props;
  return (
    <ul aria-label={words.list} className="flex flex-col gap-3 tablet:hidden">
      {keys.map((key) => (
        <li key={key.id}>
          <Card padding="compact" tone="flat" className="flex flex-col gap-2">
            <span className="font-semibold wrap-anywhere">
              {displayName(key.name)}
            </span>
            <ApiKeyScopes scopes={key.scopes} />
            <ApiKeyExpiry keyRow={key} zone={zone} words={words} />
            <span className="text-secondary text-text-muted">
              {createdText(key, zone, words)}
            </span>
            <ApiKeyRevokeButton
              keyRow={key}
              words={words}
              onRevoke={onRevoke}
            />
          </Card>
        </li>
      ))}
    </ul>
  );
}
// J15's keys on a phone (J15 §10): a card for each key with its name, scope Pills, expiry, creator and a full-width Revoke.
