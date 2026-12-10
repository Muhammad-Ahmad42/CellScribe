"use client";

import { useEffect, useEffectEvent } from "react";

import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import { failureLine } from "../lib/failure-line";
import type { RunIssuesWords } from "../lib/worklist-words";

export function useMoreFailure(
  error: AppError | null,
  words: RunIssuesWords,
  retry: () => void,
) {
  const { show } = useToast();
  const tell = useEffectEvent((failure: AppError) => {
    show({
      tone: "alert",
      message: failureLine(words.own.moreFailed, failure, words.states),
      action: { label: words.states.retry, onAct: retry },
      retryAfter: failure.retryAfter ?? undefined,
    });
  });
  useEffect(() => {
    if (error) tell(error);
  }, [error]);
}
// One alert toast per failed "Show all" (E6 §7): what failed, its cause line and Retry; the rows already shown stay.
