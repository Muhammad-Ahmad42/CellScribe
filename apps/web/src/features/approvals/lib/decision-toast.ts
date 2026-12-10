import { fillWords } from "@/lib/approvals";
import type { AppError } from "@/lib/errors";
import type { ToastInput } from "@/lib/toasts";

import type { Approval } from "../schemas/approval-schema";
import { capitalObject, objectOf } from "./approval-text";
import type { HomeApprovalWords } from "./approval-words";

type Words = Pick<HomeApprovalWords, "types" | "toasts">;

export interface ToastLinks {
  view: (() => void) | null;
  retry: () => void;
}

export function successToast(
  words: Words,
  item: Approval,
  decision: "approved" | "rejected",
  links: ToastLinks,
): ToastInput {
  const own = words.types[item.subject_type];
  const message = fillWords(words.toasts[decision], {
    Type: own.one,
    label: item.label,
  });
  return {
    tone: "status",
    message,
    action: links.view ? { label: own.view, onAct: links.view } : undefined,
  };
}

export function failureToast(
  words: Words,
  item: Approval,
  error: AppError,
  links: ToastLinks,
): ToastInput | null {
  const { toasts } = words;
  const object = objectOf(words.types, item);
  if (error.status === 412) return null;
  if (error.status === 409) {
    return {
      tone: "status",
      message: fillWords(toasts.alreadyDecided, { object }),
    };
  }
  if (error.kind === "not_found") {
    const Object = capitalObject(words.types, item);
    return { tone: "status", message: fillWords(toasts.gone, { Object }) };
  }
  if (error.kind === "permission") {
    return { tone: "alert", message: fillWords(toasts.forbidden, { object }) };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillWords(toasts.rateLimited, { seconds });
    return { tone: "alert", message, retryAfter: seconds };
  }
  const cause = toasts.causes[error.cause ?? "server"];
  return {
    tone: "alert",
    message: fillWords(toasts.failed, { object, cause }),
    action: { label: toasts.retry, onAct: links.retry },
  };
}
// The toasts of a decision (E7 §7, §8): approved or rejected with "View", and 409, 404, 403, 429 and a failure with Retry.
