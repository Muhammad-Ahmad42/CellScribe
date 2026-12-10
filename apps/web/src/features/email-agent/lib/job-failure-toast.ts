import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { JobsWords } from "./jobs-words";

export interface JobFailure {
  toast: ToastInput;
  reread: boolean;
  session: boolean;
}

const CONFLICT = 409;

const status = (message: string): ToastInput => ({ tone: "status", message });
const alert = (message: string): ToastInput => ({ tone: "alert", message });

export function jobFailure(
  words: JobsWords["toasts"],
  label: string,
  error: AppError,
  retry: () => void,
): JobFailure {
  const same = { reread: false, session: false };
  if (error.status === CONFLICT) {
    const toast = status(fillTemplate(words.notFailed, { label }));
    return { ...same, toast, reread: true };
  }
  if (error.kind === "not_found") {
    const toast = status(fillTemplate(words.gone, { label }));
    return { ...same, toast, reread: true };
  }
  if (error.kind === "permission") {
    return { ...same, toast: alert(words.forbidden), session: true };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(words.rateLimited, { seconds });
    return { ...same, toast: { ...alert(message), retryAfter: seconds } };
  }
  const cause = words.causes[error.cause ?? "server"];
  const message = fillTemplate(words.failed, { label, cause });
  const action = { label: words.tryAgain, onAct: retry };
  return { ...same, toast: { ...alert(message), action } };
}
// The toast of a failed retry (F4 §7): 409 and 404 as status with a fresh list, 403 with a session refresh, 429 waiting, else Try again.
