import { ErrorState } from "@/components/feedback/error-state";
import { fillWords, type SendText } from "@/lib/approvals";
import type { AppError } from "@/lib/errors";

type SendReadFailedProps = {
  error: AppError;
  words: SendText;
  onRetry: () => void;
};

export function SendReadFailed({ error, words, onRetry }: SendReadFailedProps) {
  const cause = words.causes[error.cause ?? "server"];
  return (
    <ErrorState
      title={words.readFailed}
      description={`${cause} ${words.nothingSent}`}
      traceId={
        error.traceId
          ? fillWords(words.reference, { traceId: error.traceId })
          : undefined
      }
      retryLabel={words.retry}
      onRetry={onRetry}
    />
  );
}
// O6's read failure (O6 §8): "Couldn't load the message", the shared cause, "Nothing was sent.", the reference and Retry.
