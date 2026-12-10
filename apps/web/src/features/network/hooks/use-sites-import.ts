"use client";

import { useStore } from "zustand";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { SitesWords } from "../lib/sites-words";
import {
  createSitesImportStore,
  type SitesImportOutcome,
} from "../store/sites-import-store";

type ImportContext = {
  workspaceId: string;
  words: SitesWords;
  onImported: () => void;
};

export function useFailureToast(words: SitesWords) {
  const { show } = useToast();
  return (error: AppError, message: string, retry: () => void) => {
    if (error.kind === "rate_limited") {
      const seconds = error.retryAfter ?? 30;
      const text = fillTemplate(words.toasts.rateLimited, { seconds });
      show({ tone: "alert", message: text, retryAfter: seconds });
      return;
    }
    const action = { label: words.toasts.retry, onAct: retry };
    show({ tone: "alert", message, action });
  };
}

export function useSitesImport({
  workspaceId,
  words,
  onImported,
}: ImportContext) {
  const store = useScopedStore(`network.sites.import:${workspaceId}`, () =>
    createSitesImportStore(workspaceId),
  );
  const state = useStore(store);
  const { show } = useToast();
  const fail = useFailureToast(words);
  const start = (): void => {
    void store
      .getState()
      .start()
      .then((outcome: SitesImportOutcome) => {
        if (outcome.kind === "done") {
          const count = outcome.result.cellsUpdated;
          show({
            tone: "status",
            message: fillTemplate(words.toasts.imported, { count }),
          });
          onImported();
        }
        if (outcome.kind === "failed") {
          fail(outcome.error, words.toasts.importFailed, start);
        }
      });
  };
  return {
    state,
    choose: (file: File) => state.choose(file),
    start,
    clear: state.clear,
  };
}

export type SitesImportView = ReturnType<typeof useSitesImport>;
// J9's import (J9 §7): the file chosen and sent, its toast and the table read again when done, or an alert toast with Retry or the wait.
