import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { ReplyWords } from "./reply-words";

export function replyFailureToast(
  words: ReplyWords["toasts"],
  error: AppError,
  retry: () => void,
): ToastInput | null {
  if (error.status === 412) return null;
  if (error.status === 409)
    return { tone: "status", message: words.alreadyDecided };
  if (error.kind === "not_found")
    return { tone: "status", message: words.gone };
  if (error.kind === "permission")
    return { tone: "alert", message: words.forbidden };
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return {
      tone: "alert",
      message: fillTemplate(words.rateLimited, { seconds }),
      retryAfter: seconds,
    };
  }
  const cause = words.causes[error.cause ?? "server"];
  return {
    tone: "alert",
    message: fillTemplate(words.failed, { cause }),
    action: { label: words.retry, onAct: retry },
  };
}
// The toasts of a failed approval on F5 (F5 §8): 409 and 404 as status, 403, 429 and a failure with Retry as alerts; 412 shows a banner.
