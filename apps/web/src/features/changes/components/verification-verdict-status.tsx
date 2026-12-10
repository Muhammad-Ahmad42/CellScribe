import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

import { Skeleton } from "@/components/ui/skeleton";
import { fill, longDayTime } from "../lib/verification-figures";
import type { ChangeDetail } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationVerdictStatusProps = {
  change: ChangeDetail;
  loading: boolean;
  error: AppError | null;
  zone: string;
  words: VerificationWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function VerificationVerdictStatus(
  props: VerificationVerdictStatusProps,
) {
  const { change, loading, error, zone, words } = props;
  if (change.running) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-secondary">{words.verdict.checking}</p>
        {change.running.step ? (
          <p className="text-meta text-text-muted">{change.running.step}</p>
        ) : null}
      </div>
    );
  }
  if (error) {
    return (
      <PartError
        nested
        title={words.verdictError}
        error={error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  if (loading) {
    return (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-control w-full" />
        <Skeleton className="h-control w-full" />
      </div>
    );
  }
  const end = change.after_window_end;
  if (change.verdict_state === "waiting_for_window" && end) {
    return (
      <p className="text-secondary">
        {fill(words.verdict.waiting, longDayTime(end, zone))}
      </p>
    );
  }
  return null;
}
// What the Verdict card says before there is a verdict to show (D10 §8): waiting, comparing with its step, loading or its own error.
