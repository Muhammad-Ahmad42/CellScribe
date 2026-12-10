"use client";

import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import {
  type FieldName,
  type WriteKind,
  writeFailureOf,
} from "../lib/action-library-failure";
import type { ActionLibraryWords } from "../lib/action-library-words";
import type { ActionLibraryStore } from "../store/action-library-store";

export type FailureContext = {
  store: ActionLibraryStore;
  words: ActionLibraryWords;
  setConflict: (shown: boolean) => void;
  onGone: () => void;
  onFields?: (fields: { name: FieldName; message: string }[]) => void;
};

export function useLibraryActionFailure(context: FailureContext) {
  const { store, words, setConflict, onGone, onFields } = context;
  const { show } = useToast();
  const { refresh } = useSessionActions();
  return (error: AppError, kind: WriteKind, retry: () => void) => {
    const failure = writeFailureOf(error, kind, words);
    if (failure.to === "fields") return onFields?.(failure.fields);
    if (failure.to === "conflict") {
      setConflict(true);
      return void store.getState().refresh();
    }
    if (failure.to === "gone") {
      show({ tone: "status", message: failure.message });
      void store.getState().refresh();
      return onGone();
    }
    if (error.kind === "permission") void refresh();
    const action = failure.retry
      ? { label: words.toasts.retry, onAct: retry }
      : undefined;
    show({
      tone: "alert",
      message: failure.message,
      action,
      retryAfter: failure.seconds,
    });
  };
}
// Places a refused J13 write (J13 §7, §8): field messages, the conflict banner with a fresh read, the gone toast, or a toast with Retry.
