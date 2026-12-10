"use client";

import { useState } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { ApiKey } from "../schemas/api-keys-schema";
import { ApiKeyRevoke } from "./api-key-revoke";
import {
  ApiKeysCardBody,
  type ApiKeysCardBodyProps,
} from "./api-keys-card-body";

type ApiKeysCardProps = Omit<
  ApiKeysCardBodyProps,
  "open" | "onOpen" | "onRevoke"
> & { onRevoke: (key: ApiKey) => Promise<boolean> };

export function ApiKeysCard(props: ApiKeysCardProps) {
  const { list, words, onRevoke } = props;
  const [open, setOpen] = useState(false);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const reason = list?.withheld.find((each) => each.action === "create");
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-label={words.cards.keys}>
        <CardHead title={words.cards.keys}>
          {list ? (
            <ActionButton
              size="sm"
              kind={list.items.length > 0 ? "primary" : "secondary"}
              allowed={list.canCreate && !open}
              reason={reason?.reason}
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              {words.cards.createKey}
            </ActionButton>
          ) : null}
        </CardHead>
        <p className="text-secondary text-text-muted">{words.keys.line}</p>
        <ApiKeysCardBody
          {...props}
          open={open}
          onOpen={setOpen}
          onRevoke={setRevoking}
        />
        <ApiKeyRevoke
          revoking={revoking}
          words={words.revokeDialog}
          onConfirm={(key) => void onRevoke(key)}
          onClose={() => setRevoking(null)}
        />
      </section>
    </Card>
  );
}
// J15's API keys card (J15 §4.7): its head with Create a key, the line, its content, and O13 for Revoke.
