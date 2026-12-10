import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { ComplaintWords } from "./complaints-words";

export function sendFailureToast(
  words: ComplaintWords,
  error: AppError,
  retry: () => void,
): ToastInput {
  const { toasts } = words.view;
  const { toasts: shared, editor } = words.reply;
  if (error.status === 409) {
    return { tone: "status", message: toasts.alreadySent };
  }
  if (error.status === 412) {
    return {
      tone: "status",
      message: `${editor.changedLead} ${editor.changedDecide}`,
    };
  }
  if (error.kind === "permission") {
    return { tone: "alert", message: toasts.forbidden };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return {
      tone: "alert",
      message: fillTemplate(shared.rateLimited, { seconds }),
      retryAfter: seconds,
    };
  }
  const cause = shared.causes[error.cause ?? "server"];
  return {
    tone: "alert",
    message: fillTemplate(toasts.sendFailed, { cause }),
    action: { label: shared.retry, onAct: retry },
  };
}
// The toasts of a failed send for approval (F8 §8): 409 and 412 as status, 403 and 429 as alerts, a failure with Retry and the same key.
