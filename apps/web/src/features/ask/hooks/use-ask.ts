"use client";

import { useStore } from "zustand";

import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore } from "@/lib/store";

import type { IssueCitation } from "../schemas/question";
import {
  addAnswerToNote,
  askQuestion,
  refreshAnswer,
  retryQuestion,
} from "../store/ask-actions";
import { askStoreKey, createAskStore, entryOf } from "../store/ask-store";

export function useAsk(workspaceId: string) {
  const store = useScopedStore(askStoreKey(workspaceId), createAskStore);
  const entries = useStore(store, (state) => state.entries);
  const current = useStore(store, (state) => entryOf(state, state.currentKey));
  const paused = useStore(store, (state) => state.paused);
  const denied = useStore(store, (state) => state.denied);
  useLiveEvent(["job.progress"], (event) => {
    if (event.resource_type !== "question" || !event.resource_id) return;
    void refreshAnswer(store, workspaceId, event.resource_id);
  });
  return {
    entries,
    current,
    paused,
    denied,
    busy: Boolean(current?.sending || current?.answer?.status === "running"),
    ask: (text: string, issueId: string | null) =>
      askQuestion(store, workspaceId, { text, issueId }),
    retry: (key: string) => retryQuestion(store, workspaceId, key),
    show: (key: string) => store.setState({ currentKey: key }),
    addToNote: (key: string, citation: IssueCitation) =>
      addAnswerToNote(store, workspaceId, key, citation),
  };
}

export type AskView = ReturnType<typeof useAsk>;
// D11's selector hook (D11 §5): this visit's questions, the one shown, the budget hold, and the actions; reads again on job.progress.
