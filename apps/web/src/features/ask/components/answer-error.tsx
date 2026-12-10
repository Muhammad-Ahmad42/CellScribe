import {
  type AccessWords,
  causeLine,
  fillWords,
} from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";

import type { AskWords } from "../lib/ask-words";
import type { QuestionEntry } from "../store/ask-store";

type AnswerErrorProps = {
  entry: QuestionEntry;
  words: AskWords["answer"];
  access: AccessWords;
  onRetry: () => void;
};

export function AnswerError({
  entry,
  words,
  access,
  onRetry,
}: AnswerErrorProps) {
  const traceId = entry.error?.traceId ?? entry.answer?.trace_id ?? null;
  return (
    <ErrorState
      nested
      className="border-0 bg-transparent p-0 shadow-none"
      title={words.failedTitle}
      description={causeLine(entry.error, access)}
      traceId={traceId ? fillWords(access.reference, { traceId }) : undefined}
      retryLabel={words.retry}
      onRetry={onRetry}
    />
  );
}
// A failed answer (D11 §8; 06 §9): the critical title, the shared cause and "Nothing was lost.", its reference and Retry.
