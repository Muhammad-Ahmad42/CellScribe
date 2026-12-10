"use client";

import {
  type PartErrorWords,
  referenceLine,
} from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { type AppError, errorCause } from "@/lib/errors";

import type { VerifyWords } from "../lib/verify-words";

type VerifyErrorProps = {
  error: AppError;
  words: VerifyWords;
  access: Pick<PartErrorWords, "reference">;
  onRetry(): void;
};

export function VerifyError({
  error,
  words,
  access,
  onRetry,
}: VerifyErrorProps) {
  const cause = errorCause(error) ?? "server";
  return (
    <ErrorState
      heading
      className="w-full max-w-sign-in-card"
      title={words.unavailable}
      description={words.cause[cause]}
      traceId={referenceLine(error, access)}
      retryLabel={words.retry}
      onRetry={onRetry}
    />
  );
}
// A3's link-check error (A3 §8): the cause line without "Nothing was lost.", since confirming an email is a write, and a Retry.
