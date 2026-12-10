"use client";

import { useState } from "react";

import { displayName, fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { FieldMessage } from "../lib/integrations-failure";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey, ApiKeyCreate } from "../schemas/api-keys-schema";
import {
  type ApiKeysStore,
  createApiKey,
  revokeApiKey,
  showMoreApiKeys,
} from "../store/api-keys-store";
import { useIntegrationFailure } from "./use-integration-failure";

type Context = {
  workspaceId: string;
  store: ApiKeysStore;
  words: IntegrationsWords;
  onFresh: (made: { name: string; secret: string }) => void;
};

export type CreateRequest = {
  body: ApiKeyCreate;
  onFields: (fields: FieldMessage[]) => void;
  onFresh: () => void;
};

export function useApiKeyMore(workspaceId: string, store: ApiKeysStore) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const more = async (): Promise<void> => {
    setState("loading");
    const outcome = await showMoreApiKeys(store, workspaceId);
    setState(outcome.ok ? "idle" : "error");
  };
  return { more, moreState: state };
}

export function replayedToast(
  words: IntegrationsWords,
  key: ApiKey | null,
  revoke: (key: ApiKey) => void,
) {
  const label = words.toasts.revokeNow;
  const action = key ? { label, onAct: () => revoke(key) } : undefined;
  return { tone: "alert" as const, message: words.toasts.replayed, action };
}

function useApiKeyRevoke(context: Context) {
  const { workspaceId, store, words } = context;
  const { show } = useToast();
  const fail = useIntegrationFailure(words);
  const revoke = async (key: ApiKey): Promise<boolean> => {
    const outcome = await revokeApiKey(store, workspaceId, key);
    const name = displayName(key.name);
    if (!outcome.ok) {
      const retry = () => void revoke(key);
      const onGone = () => void store.getState().refresh();
      fail(outcome.error, { kind: "revoke", subject: name, retry, onGone });
      return false;
    }
    const message = fillTemplate(words.toasts.revoked, { name });
    show({ tone: "status", message });
    return true;
  };
  return revoke;
}

export function useApiKeyWrites(context: Context) {
  const { workspaceId, store, words, onFresh } = context;
  const { show } = useToast();
  const fail = useIntegrationFailure(words);
  const revoke = useApiKeyRevoke(context);
  const create = async (request: CreateRequest): Promise<boolean> => {
    const { body, onFields, onFresh: onFreshCheck } = request;
    const made = await createApiKey(store, workspaceId, body);
    if (!made.ok) {
      const retry = () => void create(request);
      const place = { kind: "create" as const, subject: body.name, retry };
      fail(made.error, { ...place, onFields, onFresh: onFreshCheck });
      return false;
    }
    const name = displayName(body.name);
    if (made.secret) {
      onFresh({ name, secret: made.secret });
      const message = fillTemplate(words.toasts.created, { name });
      show({ tone: "status", message });
    } else {
      show(replayedToast(words, made.key, (key) => void revoke(key)));
    }
    return true;
  };
  return { create, revoke };
}
// J15's key writes (J15 §7): create hands the value on once, revoke after O13; "Show more" has its own hook and failure.
