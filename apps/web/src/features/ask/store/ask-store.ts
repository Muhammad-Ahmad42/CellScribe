import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";

import type { Answer } from "../schemas/question";

export type NoteAdded = { cellName: string; at: string };

export interface QuestionEntry {
  key: string;
  text: string;
  issueId: string | null;
  askedAt: string;
  answer: Answer | null;
  error: AppError | null;
  sending: boolean;
  adding: boolean;
  added: NoteAdded | null;
  conflict: boolean;
}

export interface AskState {
  entries: readonly QuestionEntry[];
  currentKey: string | null;
  paused: boolean;
  denied: AppError | null;
  reset(): void;
}

export type AskStore = StoreApi<AskState>;

const EMPTY = {
  entries: [] as QuestionEntry[],
  currentKey: null,
  paused: false,
  denied: null,
};

export const askStoreKey = (workspaceId: string) =>
  `ask.questions:${workspaceId}`;

export const createAskStore = (): AskStore =>
  createStore<AskState>()((set) => ({ ...EMPTY, reset: () => set(EMPTY) }));

export function patchEntry(
  store: AskStore,
  key: string,
  change: Partial<QuestionEntry>,
) {
  store.setState((state) => ({
    entries: state.entries.map((entry) =>
      entry.key === key ? { ...entry, ...change } : entry,
    ),
  }));
}

export function addEntry(store: AskStore, entry: QuestionEntry) {
  store.setState((state) => ({
    entries: [entry, ...state.entries],
    currentKey: entry.key,
  }));
}

export function dropEntry(store: AskStore, key: string) {
  store.setState((state) => {
    const entries = state.entries.filter((entry) => entry.key !== key);
    const currentKey =
      state.currentKey === key ? (entries[0]?.key ?? null) : state.currentKey;
    return { entries, currentKey };
  });
}

export const entryOf = (state: AskState, key: string | null) =>
  state.entries.find((entry) => entry.key === key) ?? null;

export const entryByAnswer = (state: AskState, answerId: string) =>
  state.entries.find((entry) => entry.answer?.id === answerId) ?? null;
// D11's store (D11 §5; ADR 0004): this visit's questions in memory only, newest first, the one shown, the budget hold and a 403.
