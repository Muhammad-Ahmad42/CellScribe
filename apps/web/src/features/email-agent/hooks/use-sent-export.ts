"use client";

import { useState } from "react";
import { useStore } from "zustand";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { saveFile } from "@/lib/files/save-file";
import { fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { SentWords } from "../lib/sent-replies-words";
import type { SentFilters } from "../services/replies-service";
import { createSentExportStore } from "../store/sent-export-store";

const TOO_LARGE = "export-too-large";

function failureLine(error: AppError, words: SentWords, access: AccessWords) {
  if (error.type?.endsWith(TOO_LARGE)) return words.export.tooLarge;
  if (error.kind === "rate_limited") return causeLine(error, access);
  return `${words.export.failed} ${causeLine(error, access)}`;
}

export function useSentExport(
  workspaceId: string,
  words: SentWords,
  access: AccessWords,
) {
  const store = useScopedStore(`emailAgent.sentExport:${workspaceId}`, () =>
    createSentExportStore(workspaceId),
  );
  const pending = useStore(store, (state) => state.pending);
  const [heard, setHeard] = useState("");
  const { show } = useToast();
  const start = async (filters: SentFilters): Promise<void> => {
    if (store.getState().pending) return;
    const outcome = await store.getState().start(filters);
    if (outcome.ok) {
      saveFile(outcome.file);
      const count = outcome.file.rows;
      show({
        tone: "status",
        message: fillTemplate(words.export.done, { count }),
      });
      setHeard(fillTemplate(words.export.heard, { count }));
      return;
    }
    const { error } = outcome;
    show({
      tone: "alert",
      message: failureLine(error, words, access),
      action: { label: access.retry, onAct: () => void start(filters) },
      retryAfter: error.retryAfter ?? undefined,
    });
  };
  return { pending, heard, start };
}
// F6's export (F6 §7): the CSV through the store, saved and toasted, or an alert toast with Retry and the cause.
