"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";

import type { CreateRequest } from "../hooks/use-api-key-writes";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";
import type { ApiKeyList } from "../store/api-keys-store";
import { ApiKeysBody } from "./api-keys-body";
import { CreateKeyPanel } from "./create-key-panel";

export type ApiKeysCardBodyProps = {
  list: ApiKeyList | null;
  state: ReactNode;
  workspaceName: string;
  zone: string;
  today: string;
  words: IntegrationsWords;
  access: AccessWords;
  moreState: "idle" | "loading" | "error";
  open: boolean;
  onCreate: (request: CreateRequest) => Promise<boolean>;
  onOpen: (open: boolean) => void;
  onRevoke: (key: ApiKey) => void;
  onMore: () => void;
};

export function ApiKeysCardBody(props: ApiKeysCardBodyProps) {
  const { list, state, today, words, open, onCreate, onOpen } = props;
  if (!list) return state;
  return (
    <>
      {open ? (
        <CreateKeyPanel
          scopes={list.scopes}
          today={today}
          maxDays={list.maxExpiryDays}
          words={words.create}
          mfa={words.mfa}
          onCreate={onCreate}
          onClose={() => onOpen(false)}
        />
      ) : null}
      {list.items.length === 0 ? (
        <EmptyState
          title={words.keys.emptyTitle}
          description={words.keys.emptyLine}
          actionLabel={words.cards.createKey}
          onAction={() => onOpen(true)}
        />
      ) : (
        <ApiKeysBody {...props} list={list} />
      )}
    </>
  );
}
// J15's keys card content (J15 §4.7, §8): the create panel, then the keys, or "No keys yet" with its small button, or the state.
