"use client";

import { useState } from "react";
import { useStore } from "zustand";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { SenderEntry } from "../schemas/sender-entry-schema";
import {
  addSender,
  moreStoreOf,
  removeSender,
  type SenderStore,
  showMoreSenders,
} from "../store/sender-allowlist-store";

type SenderListOptions = {
  store: SenderStore;
  workspaceId: string;
  words: AgentSettingsWords["senders"];
  focusAfter: (entry: SenderEntry) => () => void;
};

export function useSenderList(options: SenderListOptions) {
  const { store, workspaceId, words, focusAfter } = options;
  const { show } = useToast();
  const more = useStore(moreStoreOf(workspaceId));
  const [loaded, setLoaded] = useState("");
  const fill = (template: string, entry: SenderEntry) =>
    fillTemplate(template, { pattern: entry.pattern });
  const undo = async (entry: SenderEntry): Promise<void> => {
    const body = { pattern: entry.pattern, note: entry.note };
    const outcome = await addSender(store, workspaceId, body);
    if (outcome.ok) {
      show({ tone: "status", message: fill(words.backToast, entry) });
      return;
    }
    const retry = { label: words.retry, onAct: () => void undo(entry) };
    show({ tone: "alert", message: words.backFailed, action: retry });
  };
  const remove = async (entry: SenderEntry): Promise<void> => {
    const focusNext = focusAfter(entry);
    const outcome = await removeSender(store, workspaceId, entry.id);
    if (outcome.ok) {
      focusNext();
      const action = { label: words.undo, onAct: () => void undo(entry) };
      show({
        tone: "status",
        message: fill(words.removedToast, entry),
        action,
      });
      return;
    }
    const retry = { label: words.retry, onAct: () => void remove(entry) };
    show({ tone: "alert", message: words.removeFailed, action: retry });
  };
  const showMore = async () => {
    const count = await showMoreSenders(store, workspaceId);
    if (count) setLoaded(fillTemplate(words.moreLoaded, { count }));
  };
  return { remove, showMore, more, loaded };
}
// J10's allowlist rows (J10 §7): a sender removed with Undo in its toast, Undo adding it back, and the next 50 shown and announced.
