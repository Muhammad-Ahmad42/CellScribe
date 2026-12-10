import { ActionButton } from "@/components/ui/action-button";

import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";

type RetryStepProps = {
  run: Run;
  words: ProgressWords;
  onRetry: () => void;
};

export function RetryStep({ run, words, onRetry }: RetryStepProps) {
  const allowed = run.allowed_actions.includes("retry");
  const withheld = run.withheld_actions.find(
    ({ action }) => action === "retry",
  );
  if (!allowed && !withheld) return null;
  return (
    <ActionButton
      size="sm"
      allowed={allowed}
      reason={withheld?.reason}
      onClick={onRetry}
    >
      {words.failure.retry}
    </ActionButton>
  );
}
// "Retry" on a failed step (E5 §7): offered while the run allows it, disabled with the API's reason while it is withheld, else hidden.
