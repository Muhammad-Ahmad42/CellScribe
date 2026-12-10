"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { causeLine, referenceLine } from "@/components/feedback/access-words";
import { useFocusAfterRetry } from "@/components/feedback/use-focus-after-retry";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import { Button } from "@/components/ui/button";
import type { AppError } from "@/lib/errors";

type ChooseWorkspaceErrorProps = {
  error: AppError | null;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ChooseWorkspaceError({
  error,
  access,
  onRetry,
}: ChooseWorkspaceErrorProps) {
  const waiting = useRetryWait(error);
  const retry = useFocusAfterRetry(onRetry);
  const reference = referenceLine(error, access);
  return (
    <div role="alert" className="flex flex-col items-center gap-2 text-center">
      <p className="text-body text-text-muted">{causeLine(error, access)}</p>
      {reference ? (
        <p className="font-mono text-source-link-sm text-text-muted">
          {reference}
        </p>
      ) : null}
      <Button disabled={waiting} onClick={retry}>
        {access.retry}
      </Button>
    </div>
  );
}
// B4's error body (B4 §8): the shared cause line with "Nothing was lost.", the reference when there is one, and Retry.
