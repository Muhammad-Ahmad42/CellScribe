"use client";

import { useEffect, useEffectEvent } from "react";

import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

type FailureToast = {
  message: string;
  retryLabel: string;
  onRetry: () => void;
};

export function useMoreFailureToast(
  error: AppError | null,
  toast: FailureToast,
) {
  const { show } = useToast();
  const tell = useEffectEvent((failure: AppError) => {
    show({
      tone: "alert",
      message: toast.message,
      action: { label: toast.retryLabel, onAct: toast.onRetry },
      retryAfter: failure.retryAfter ?? undefined,
    });
  });
  useEffect(() => {
    if (error) tell(error);
  }, [error]);
}
// One alert toast per failed "Show more jobs" (F4 §7): what failed and Retry, once for each failure.
