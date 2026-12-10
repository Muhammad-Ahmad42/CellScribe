"use client";

import { useState } from "react";

import { displayName, fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { FieldMessage } from "../lib/integrations-failure";
import type { IntegrationsWords } from "../lib/integrations-words";
import type {
  Integration,
  IntegrationCreate,
} from "../schemas/integrations-schema";
import {
  connectIntegration,
  type IntegrationsStore,
  testIntegration,
} from "../store/integrations-store";
import { useIntegrationFailure } from "./use-integration-failure";

type Context = {
  workspaceId: string;
  store: IntegrationsStore;
  words: IntegrationsWords;
};

export type ConnectRequest = {
  body: IntegrationCreate;
  kindLabel: string;
  onFields: (fields: FieldMessage[]) => void;
  onFresh: () => void;
};

function useIntegrationTest(context: Context) {
  const { workspaceId, store, words } = context;
  const { show } = useToast();
  const fail = useIntegrationFailure(words);
  const [testing, setTesting] = useState<readonly string[]>([]);
  const test = async (row: Integration): Promise<void> => {
    setTesting((held) => [...held, row.id]);
    const outcome = await testIntegration(store, workspaceId, row);
    setTesting((held) => held.filter((id) => id !== row.id));
    if (!outcome.ok) {
      const retry = () => void test(row);
      return fail(outcome.error, { kind: "test", subject: row.name, retry });
    }
    const after = outcome.data?.data.find((each) => each.id === row.id);
    if (after?.status !== "connected") return;
    const name = displayName(row.name);
    show({
      tone: "status",
      message: fillTemplate(words.toasts.answered, { name }),
    });
  };
  return { testing, test };
}

export function useIntegrationWrites(context: Context) {
  const { workspaceId, store, words } = context;
  const { show } = useToast();
  const fail = useIntegrationFailure(words);
  const { testing, test } = useIntegrationTest(context);
  const connect = async (request: ConnectRequest): Promise<boolean> => {
    const { body, kindLabel, onFields, onFresh } = request;
    const outcome = await connectIntegration(store, workspaceId, body);
    if (!outcome.ok) {
      const retry = () => void connect(request);
      const place = { subject: kindLabel, retry, onFields, onFresh };
      fail(outcome.error, { kind: "connect", ...place });
      return false;
    }
    const made = outcome.data?.data.at(-1);
    const name = displayName(body.name);
    const action = made
      ? { label: words.toasts.test, onAct: () => void test(made) }
      : undefined;
    const message = fillTemplate(words.toasts.connected, { name });
    show({ tone: "status", message, action });
    return true;
  };
  return { testing, test, connect };
}
// J15's writes (J15 §7): Test with its button busy and "{name} answered."; Connect with its toast and a Test action.
