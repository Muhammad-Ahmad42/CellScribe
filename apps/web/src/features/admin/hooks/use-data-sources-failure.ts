"use client";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { DataSourcesWords } from "../lib/data-sources-words";

export interface FailureContext {
  words: DataSourcesWords;
  onConflict: () => void;
}

export function useDataSourcesFailure({ words, onConflict }: FailureContext) {
  const { show } = useToast();
  return (error: AppError, message: string, retry: () => void) => {
    if (error.kind === "conflict" && error.status === 412) {
      onConflict();
      return;
    }
    if (error.kind === "rate_limited") {
      const seconds = error.retryAfter ?? 30;
      show({
        tone: "alert",
        message: fillTemplate(words.rateLimited, { seconds }),
        retryAfter: seconds,
      });
      return;
    }
    show({
      tone: "alert",
      message,
      action: { label: words.retry, onAct: retry },
    });
  };
}
// One way J7's writes fail (J7 §7, §8): a 412 shows the conflict banner, a 429 its wait, anything else an alert toast with Retry.
