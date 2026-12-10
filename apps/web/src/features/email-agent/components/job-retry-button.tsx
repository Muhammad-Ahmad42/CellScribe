"use client";

import { ActionButton } from "@/components/ui/action-button";

import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";

type JobRetryButtonProps = {
  row: JobRowView;
  words: JobsWords;
  pending: boolean;
  block?: boolean;
  onRetry: () => void;
};

export function JobRetryButton(props: JobRetryButtonProps) {
  const { row, words, pending, block, onRetry } = props;
  if (!row.retry) return null;
  return (
    <ActionButton
      size="sm"
      block={block}
      aria-label={row.retryName}
      allowed={row.retry.allowed && !pending}
      reason={row.retry.reason}
      loading={pending}
      onClick={onRetry}
    >
      {words.retry}
    </ActionButton>
  );
}
// F4's "Retry" (F4 §7): small, named with its job, disabled with its roles when not allowed, loading while its request runs.
