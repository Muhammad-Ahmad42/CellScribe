"use client";

import { useEffect } from "react";

import { fillWords } from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { asAppError, reportError } from "@/lib/errors";

export interface PageErrorWords {
  title: string;
  description: string;
  reference: string;
  retry: string;
}

type PageErrorProps = {
  error: unknown;
  retry: () => void;
  words: PageErrorWords;
};

export function PageError({ error, retry, words }: PageErrorProps) {
  useEffect(() => {
    reportError(error);
  }, [error]);
  const { traceId } = asAppError(error);
  return (
    <ErrorState
      title={words.title}
      description={words.description}
      traceId={traceId ? fillWords(words.reference, { traceId }) : undefined}
      retryLabel={words.retry}
      onRetry={retry}
    />
  );
}
// The page error in main (C1 §8, 06 §14): "Couldn't show this page", reported once, with its reference and Retry; the frame keeps working.
