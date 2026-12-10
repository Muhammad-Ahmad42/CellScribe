import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { PlansWords } from "./plans-words";

export function plansFailureToast(
  error: AppError,
  message: string,
  words: PlansWords["toasts"],
  retry: () => void,
): ToastInput {
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return {
      tone: "alert",
      message: fillTemplate(words.rateLimited, { seconds }),
      retryAfter: seconds,
    };
  }
  if (error.kind === "permission") {
    return { tone: "alert", message: words.forbidden };
  }
  return {
    tone: "alert",
    message,
    action: { label: words.retry, onAct: retry },
  };
}
// What a refused J18 write says (J18 §7, §8): the wait on a 429, the reason on a 403, or the failure with Retry.
