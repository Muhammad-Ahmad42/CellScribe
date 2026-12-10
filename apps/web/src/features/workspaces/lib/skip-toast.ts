import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { SetupToastWords } from "./setup-checklist-words";

export interface SkipTry {
  step: string;
  skipped: boolean;
}

export function skippedToast(
  { step, skipped }: SkipTry,
  words: SetupToastWords,
  onUndo: () => void,
): ToastInput {
  if (!skipped) {
    const message = fillTemplate(words.restored, { step });
    return { tone: "status", message };
  }
  return {
    tone: "status",
    message: fillTemplate(words.skipped, { step }),
    action: { label: words.undo, onAct: onUndo },
  };
}

export function skipFailedToast(
  { skipped }: SkipTry,
  error: AppError,
  words: SetupToastWords,
  onRetry: () => void,
): ToastInput {
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return {
      tone: "alert",
      message: fillTemplate(words.rateLimited, { seconds }),
      retryAfter: seconds,
    };
  }
  return {
    tone: "alert",
    message: skipped ? words.skipFailed : words.undoFailed,
    action: { label: words.retry, onAct: onRetry },
  };
}
// The toasts of a skip and its undo (B5 §7, §8): done with Undo, back on the checklist, a failure with Retry, or a rate limit's wait.
