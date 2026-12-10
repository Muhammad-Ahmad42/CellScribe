import type { AppError } from "@/lib/errors";
import { errorCause } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { AuditWords } from "./audit-words";

const MINUTE_S = 60;

export function causeText(error: AppError, words: AuditWords): string {
  if (error.kind === "rate_limited") {
    return fillTemplate(words.cause.rateLimited, {
      seconds: String(error.retryAfter ?? 0),
    });
  }
  const cause = errorCause(error);
  if (cause === "timeout") return words.cause.timeout;
  if (cause === "network") return words.cause.network;
  return words.cause.server;
}

export function checkToast(
  error: AppError,
  words: AuditWords,
  retry: () => void,
): ToastInput {
  const { chain } = words;
  if (error.kind === "conflict") {
    return { tone: "status", message: chain.alreadyRunning };
  }
  if (error.kind === "rate_limited") {
    const minutes = Math.max(1, Math.ceil((error.retryAfter ?? 0) / MINUTE_S));
    return {
      tone: "status",
      message: fillTemplate(chain.tooSoon, { minutes: String(minutes) }),
    };
  }
  if (error.kind === "permission") {
    return { tone: "alert", message: chain.forbidden };
  }
  return {
    tone: "alert",
    message: fillTemplate(chain.startFailed, {
      cause: causeText(error, words),
    }),
    action: { label: chain.retry, onAct: retry },
  };
}

export function exportToast(
  error: AppError,
  words: AuditWords,
  retry: () => void,
): ToastInput {
  const copy = words.export;
  if (error.status === 422) return { tone: "alert", message: copy.tooLarge };
  if (error.kind === "rate_limited") {
    return {
      tone: "alert",
      message: causeText(error, words),
      retryAfter: error.retryAfter ?? undefined,
    };
  }
  return {
    tone: "alert",
    message: fillTemplate(copy.failed, { cause: causeText(error, words) }),
    action: { label: copy.retry, onAct: retry },
  };
}
// J14's failure toasts (J14 §7): a check already running, too soon, refused or not started; an export too large, rate limited or failed.
