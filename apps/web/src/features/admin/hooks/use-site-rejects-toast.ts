"use client";

import { useEffect, useEffectEvent } from "react";

import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import type { DataSourcesWords } from "../lib/data-sources-words";

export function useSiteRejectsToast(
  error: AppError | null,
  words: DataSourcesWords,
  retry: () => void,
) {
  const { show } = useToast();
  const tell = useEffectEvent((failure: AppError) => {
    show({
      tone: "alert",
      message: words.rejects.moreFailed,
      action: { label: words.retry, onAct: retry },
      retryAfter: failure.retryAfter ?? undefined,
    });
  });
  useEffect(() => {
    if (error) tell(error);
  }, [error]);
}
// "Couldn't load more" with Retry (J7 §7), once for each failed page of rejected rows.
