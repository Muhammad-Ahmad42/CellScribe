import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import type { AppError } from "@/lib/errors";

import { fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";

type IssuePreviewProblemProps = {
  error: AppError;
  words: IssuePreviewWords;
  onRetry: () => void;
  onClose: () => void;
};

function causeLine(error: AppError, words: IssuePreviewWords) {
  const { cause } = words.states;
  if (error.retryAfter) {
    return fillWords(cause.rateLimited, { seconds: error.retryAfter });
  }
  if (error.cause === "timeout") return cause.timeout;
  if (error.cause === "network") return cause.network;
  return cause.server;
}

export function IssuePreviewProblem(props: IssuePreviewProblemProps) {
  const { error, words, onRetry, onClose } = props;
  const { own, states } = words;
  if (error.kind === "not_found" || error.kind === "permission") {
    const missing = error.kind === "not_found";
    const roles = error.requiredRoles?.join(own.menu.rolesJoin);
    const line = missing
      ? own.notFoundLine
      : roles
        ? fillWords(own.menu.needsRoles, { roles })
        : (error.detail ?? "");
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <span className="font-semibold">
          {missing ? own.notFoundTitle : own.forbiddenTitle}
        </span>
        <span className="text-meta text-text-muted">{line}</span>
        <Button size="sm" onClick={onClose}>
          {own.close}
        </Button>
      </div>
    );
  }
  return (
    <ErrorState
      nested
      title={own.error}
      description={causeLine(error, words)}
      traceId={
        error.traceId
          ? fillWords(states.reference, { traceId: error.traceId })
          : undefined
      }
      retryLabel={states.retry}
      onRetry={onRetry}
    />
  );
}
// O16's failures (O16 §8): not found and no permission with "Close the preview"; else the error with its cause, reference and Retry.
