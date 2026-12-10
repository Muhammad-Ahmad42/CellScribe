"use client";

import {
  causeLine,
  type PartErrorWords,
  referenceLine,
} from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { useFocusAfterRetry } from "@/components/feedback/use-focus-after-retry";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import type { AppError } from "@/lib/errors";

type PartErrorProps = {
  title: string;
  error: AppError | null;
  access: PartErrorWords;
  onRetry: () => void;
  className?: string;
  heading?: boolean;
  nested?: boolean;
};

export function PartError({
  title,
  error,
  access,
  onRetry,
  className,
  heading,
  nested,
}: PartErrorProps) {
  const waiting = useRetryWait(error);
  const retry = useFocusAfterRetry(onRetry);
  return (
    <ErrorState
      className={className}
      heading={heading}
      nested={nested}
      title={title}
      description={causeLine(error, access)}
      traceId={referenceLine(error, access)}
      retryLabel={access.retry}
      retryDisabled={waiting}
      onRetry={retry}
    />
  );
}
// One part's error (06 §9): what failed, the shared cause line with "Nothing was lost.", its reference, and a Retry that waits after a 429.
