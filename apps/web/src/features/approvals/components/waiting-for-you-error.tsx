"use client";

import { causeLine, referenceLine } from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import type { AppError } from "@/lib/errors";

import type { HomeApprovalWords } from "../lib/approval-words";

type WaitingForYouErrorProps = {
  words: HomeApprovalWords;
  error: AppError | null;
  onRetry: () => void;
};

export function WaitingForYouError({
  words,
  error,
  onRetry,
}: WaitingForYouErrorProps) {
  const waiting = useRetryWait(error);
  const { home, states } = words;
  return (
    <ErrorState
      label={home.title}
      title={home.errorTitle}
      description={causeLine(error, states)}
      traceId={referenceLine(error, states)}
      retryLabel={states.retry}
      retryDisabled={waiting}
      onRetry={onRetry}
      className="min-h-summary-card-min"
    />
  );
}
// The card when a read fails (D1 §8): its name, "Couldn't load your approvals", the shared error lines, and Retry for this card only.
